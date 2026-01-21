import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Constants
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10; // max 10 creations per minute per IP
const MAX_URL_LENGTH = 2048;
const CODE_LENGTH = 6;
const FALLBACK_CODE_LENGTH = 8;
const MAX_CODE_ATTEMPTS = 10;

// Rate limiting for public link creation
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

// Cleanup old entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitMap.entries()) {
    if (now > entry.resetTime) {
      rateLimitMap.delete(ip);
    }
  }
}, 5 * 60 * 1000);

// Generate random code
function generateCode(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// SSRF Protection: Check if hostname is private/internal
function isPrivateOrReservedHost(hostname: string): boolean {
  const lowerHost = hostname.toLowerCase();
  
  // Block localhost variants
  if (lowerHost === 'localhost' || lowerHost === 'localhost.localdomain') {
    return true;
  }
  
  // Block common internal hostnames
  const blockedHosts = [
    'internal', 'intranet', 'private', 'local',
    'metadata', 'metadata.google.internal',
    '169.254.169.254', // AWS/GCP metadata
    'instance-data', 'instance-metadata'
  ];
  if (blockedHosts.some(blocked => lowerHost === blocked || lowerHost.endsWith('.' + blocked))) {
    return true;
  }
  
  // Check for IP addresses
  const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b, c, d] = ipv4Match.map(Number);
    
    // Private ranges (RFC 1918)
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    
    // Loopback (127.0.0.0/8)
    if (a === 127) return true;
    
    // Link-local (169.254.0.0/16) - includes metadata endpoints
    if (a === 169 && b === 254) return true;
    
    // Reserved/special ranges
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
    if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
    if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 (TEST-NET-1)
    if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 (TEST-NET-2)
    if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 (TEST-NET-3)
    if (a >= 224) return true; // Multicast and reserved (224.0.0.0+)
  }
  
  // Block IPv6 localhost and private (basic check)
  if (lowerHost === '::1' || lowerHost === '[::1]') return true;
  if (lowerHost.startsWith('fc') || lowerHost.startsWith('fd')) return true; // Unique local
  if (lowerHost.startsWith('fe80')) return true; // Link-local
  
  return false;
}

// Validate and sanitize URL with SSRF protection
function validateUrl(url: string): { valid: boolean; error?: string; sanitized?: string } {
  // Check length first
  if (!url || typeof url !== 'string') {
    return { valid: false, error: "URL is required" };
  }
  
  const trimmed = url.trim();
  
  if (trimmed.length === 0) {
    return { valid: false, error: "URL is required" };
  }
  
  if (trimmed.length > MAX_URL_LENGTH) {
    return { valid: false, error: `URL is too long (max ${MAX_URL_LENGTH} characters)` };
  }
  
  // Parse URL
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }
  
  // Only allow http/https
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { valid: false, error: "Only http:// and https:// URLs are allowed" };
  }
  
  // SSRF Protection: Block private/internal hosts
  if (isPrivateOrReservedHost(parsed.hostname)) {
    return { valid: false, error: "URLs pointing to private or internal addresses are not allowed" };
  }
  
  // Block URLs with credentials
  if (parsed.username || parsed.password) {
    return { valid: false, error: "URLs with embedded credentials are not allowed" };
  }
  
  // Return the sanitized URL (from parsed object to normalize)
  return { valid: true, sanitized: parsed.href };
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Only allow POST
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    // Get client IP for rate limiting
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() 
      || req.headers.get("x-real-ip") 
      || "unknown";
    
    // Check rate limit
    if (isRateLimited(clientIp)) {
      console.log(`[PublicCreate] Rate limited: ${clientIp}`);
      return new Response(JSON.stringify({ 
        error: "Too many requests. Please wait a minute before creating more links." 
      }), {
        status: 429,
        headers: { 
          ...corsHeaders, 
          "Content-Type": "application/json",
          "Retry-After": "60"
        },
      });
    }

    // Parse request body
    let body: { original_url?: unknown };
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate URL with SSRF protection
    const validation = validateUrl(body.original_url as string);
    if (!validation.valid) {
      console.log(`[PublicCreate] Validation failed for ${clientIp}: ${validation.error}`);
      return new Response(JSON.stringify({ error: validation.error }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sanitizedUrl = validation.sanitized!;
    console.log(`[PublicCreate] Request from ${clientIp} for URL: ${sanitizedUrl.substring(0, 50)}...`);

    // Initialize Supabase client with service role for bypassing RLS
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Generate unique code with collision checking
    let code: string = "";
    let attempts = 0;
    let codeFound = false;

    while (attempts < MAX_CODE_ATTEMPTS) {
      code = generateCode(CODE_LENGTH);
      
      // Check if code already exists
      const { data: existing, error: checkError } = await supabase
        .from("short_links")
        .select("id")
        .eq("code", code)
        .maybeSingle();

      if (checkError) {
        console.error("[PublicCreate] Code check error:", checkError);
        throw new Error("Database error during code generation");
      }

      if (!existing) {
        codeFound = true;
        break;
      }
      
      attempts++;
    }

    // Fallback to longer code if needed
    if (!codeFound) {
      code = generateCode(FALLBACK_CODE_LENGTH);
      console.log(`[PublicCreate] Using fallback code length after ${attempts} attempts`);
    }

    // Insert the link with owner_id = null (public link)
    const { data: newLink, error: insertError } = await supabase
      .from("short_links")
      .insert({ 
        code, 
        original_url: sanitizedUrl,
        owner_id: null  // Public link - no owner
      })
      .select("id, code, original_url")
      .single();

    if (insertError) {
      console.error("[PublicCreate] Insert error:", insertError);
      
      // Handle unique constraint violation (race condition)
      if (insertError.code === '23505') {
        return new Response(JSON.stringify({ 
          error: "Failed to generate unique code. Please try again." 
        }), {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ error: "Failed to create link" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`[PublicCreate] Created link: ${newLink.code} -> ${sanitizedUrl.substring(0, 30)}...`);

    return new Response(JSON.stringify({ 
      success: true,
      code: newLink.code,
      short_url: `/${newLink.code}`
    }), {
      status: 201,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("[PublicCreate] Unexpected error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
