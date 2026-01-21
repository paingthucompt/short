import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Declare EdgeRuntime for Supabase Edge Functions background tasks
declare const EdgeRuntime: { waitUntil: (promise: Promise<unknown>) => void } | undefined;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Constants
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 100; // max requests per window per IP
const MAX_REFERRER_LENGTH = 500;
const MAX_USER_AGENT_LENGTH = 500;

// Simple in-memory rate limiting
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }
  
  entry.count++;
  return false;
}

// Cleanup old entries periodically (prevent memory leak)
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitMap.entries()) {
    if (now > entry.resetTime) {
      rateLimitMap.delete(ip);
    }
  }
}, 5 * 60 * 1000);

// Salted IP hashing for privacy
async function hashIP(ip: string): Promise<string> {
  const salt = Deno.env.get("IP_HASH_SALT");
  
  if (!salt) {
    console.warn("[Redirect] IP_HASH_SALT not configured - using fallback salt");
  }
  
  const encoder = new TextEncoder();
  const data = encoder.encode(ip + ":" + (salt || "paingthulinkssalt-fallback"));
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  // Return first 16 hex chars (8 bytes)
  return hashArray.slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Sanitize and truncate string - remove control chars and limit length
function sanitizeAndTruncate(str: string | null, maxLen: number): string | null {
  if (!str) return null;
  // Remove control characters (except tab, newline, carriage return) and null bytes
  const sanitized = str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  return sanitized.length > maxLen ? sanitized.substring(0, maxLen) : sanitized;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get client IP for rate limiting
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() 
      || req.headers.get("x-real-ip") 
      || "unknown";
    
    // Check rate limit
    if (isRateLimited(clientIp)) {
      console.log(`[Redirect] Rate limited: ${clientIp}`);
      return new Response("Too Many Requests", {
        status: 429,
        headers: { 
          ...corsHeaders, 
          "Content-Type": "text/plain",
          "Retry-After": "60"
        },
      });
    }

    // Extract code from URL path: /r/:code
    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);
    
    // Path should be like /r/fb1 -> ["r", "fb1"]
    const code = pathParts[pathParts.length - 1];
    
    console.log(`[Redirect] Request for code: ${code}`);

    if (!code || code === "r") {
      console.log("[Redirect] No code provided");
      return new Response("Not Found - No code provided", {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "text/plain" },
      });
    }

    // Validate code format (prevent injection)
    if (!/^[a-zA-Z0-9_-]+$/.test(code) || code.length > 50) {
      console.log(`[Redirect] Invalid code format: ${code}`);
      return new Response("Bad Request - Invalid code format", {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "text/plain" },
      });
    }

    // Initialize Supabase client with service role for write access
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Look up the short link
    const { data: link, error: selectError } = await supabase
      .from("short_links")
      .select("id, original_url, click_count")
      .eq("code", code)
      .maybeSingle();

    if (selectError) {
      console.error("[Redirect] Database error:", selectError);
      return new Response("Internal Server Error", {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "text/plain" },
      });
    }

    if (!link) {
      console.log(`[Redirect] Code not found: ${code}`);
      return new Response(`Not Found - Code "${code}" does not exist`, {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "text/plain" },
      });
    }

    console.log(`[Redirect] Found link: ${code} -> ${link.original_url.substring(0, 50)}`);

    // Extract and sanitize analytics data
    const referrer = sanitizeAndTruncate(req.headers.get("referer"), MAX_REFERRER_LENGTH);
    const userAgent = sanitizeAndTruncate(req.headers.get("user-agent"), MAX_USER_AGENT_LENGTH);
    const ipHash = await hashIP(clientIp);

    // Analytics logging with timeout budget - reliable but non-blocking
    const ANALYTICS_TIMEOUT_MS = 30;
    
    // Create timeout promise
    const timeoutPromise = new Promise<{ timedOut: true }>((resolve) => {
      setTimeout(() => resolve({ timedOut: true }), ANALYTICS_TIMEOUT_MS);
    });

    // Analytics operations
    const clickCountPromise = supabase
      .from("short_links")
      .update({ click_count: link.click_count + 1 })
      .eq("id", link.id);

    const clickEventPromise = supabase
      .from("click_events")
      .insert({
        link_id: link.id,
        code: code,
        referrer: referrer,
        user_agent: userAgent,
        ip_hash: ipHash,
      });

    // Race: try to complete analytics within budget, but don't block redirect
    const analyticsPromise = Promise.allSettled([clickCountPromise, clickEventPromise])
      .then((results) => {
        const [countResult, eventResult] = results;
        
        if (countResult.status === 'rejected') {
          console.error("[Redirect] Click count update rejected:", countResult.reason);
        } else if (countResult.value.error) {
          console.error("[Redirect] Click count update failed:", countResult.value.error);
        }
        
        if (eventResult.status === 'rejected') {
          console.error("[Redirect] Click event insert rejected:", eventResult.reason);
        } else if (eventResult.value.error) {
          console.error("[Redirect] Click event insert failed:", eventResult.value.error);
        }
        
        return { timedOut: false };
      });

    // Wait for either analytics to complete or timeout - whichever comes first
    const result = await Promise.race([analyticsPromise, timeoutPromise]);
    
    if (result.timedOut) {
      console.log("[Redirect] Analytics exceeded budget, continuing redirect");
      // Use waitUntil to let analytics complete in background after response
      if (typeof EdgeRuntime !== 'undefined' && EdgeRuntime.waitUntil) {
        EdgeRuntime.waitUntil(analyticsPromise);
      }
    }

    // Return 302 redirect - always succeeds regardless of analytics
    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        Location: link.original_url,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });

  } catch (error) {
    console.error("[Redirect] Unexpected error:", error);
    return new Response("Internal Server Error", {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "text/plain" },
    });
  }
});
