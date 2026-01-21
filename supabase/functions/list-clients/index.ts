import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ClientData {
  user_id: string;
  email: string | null;
  role: string;
  created_at: string;
  link_count: number;
  total_clicks: number;
}

interface PendingInvite {
  user_id: string;
  email: string;
  invited_at: string;
  invited_by: string | null;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create a Supabase client with the user's JWT
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify the user is an admin using their JWT
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if user is admin
    const { data: isAdmin } = await userClient.rpc("has_role", {
      _user_id: user.id,
      _role: "admin",
    });

    if (!isAdmin) {
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use service role client to access auth.users
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    // Get all users from auth
    const { data: { users }, error: usersError } = await adminClient.auth.admin.listUsers();

    if (usersError) {
      console.error("Error fetching users:", usersError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch users" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get all client users from user_roles
    const { data: clientRoles, error: rolesError } = await adminClient
      .from("user_roles")
      .select("user_id, role, created_at")
      .eq("role", "client")
      .order("created_at", { ascending: false });

    if (rolesError) {
      console.error("Error fetching roles:", rolesError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch client roles" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build user email map and identify pending invites
    const userEmailMap = new Map<string, string>();
    const pendingInvites: PendingInvite[] = [];
    const clientUserIds = new Set(clientRoles?.map((r) => r.user_id) || []);

    if (users) {
      for (const u of users) {
        userEmailMap.set(u.id, u.email || "");
        
        // Check if user was invited (has invited_at but no email_confirmed_at)
        // and has a client role assigned
        const isInvited = u.invited_at && !u.email_confirmed_at;
        const hasClientRole = clientUserIds.has(u.id);
        
        // Also check user_metadata for role: "client" (set during invite)
        const wasInvitedAsClient = u.user_metadata?.role === "client";
        
        if (isInvited && (hasClientRole || wasInvitedAsClient)) {
          pendingInvites.push({
            user_id: u.id,
            email: u.email || "",
            invited_at: u.invited_at || new Date().toISOString(),
            invited_by: u.user_metadata?.invited_by || null,
          });
        }
      }
    }

    // Sort pending invites by date (newest first)
    pendingInvites.sort((a, b) => 
      new Date(b.invited_at).getTime() - new Date(a.invited_at).getTime()
    );

    // Get confirmed client user IDs (exclude pending invites)
    const pendingUserIds = new Set(pendingInvites.map((p) => p.user_id));
    const confirmedClientRoles = clientRoles?.filter((r) => !pendingUserIds.has(r.user_id)) || [];
    const confirmedUserIds = confirmedClientRoles.map((r) => r.user_id);

    // Get link counts and total clicks per user
    let linkCountMap = new Map<string, number>();
    let clickCountMap = new Map<string, number>();

    if (confirmedUserIds.length > 0) {
      const { data: linkStats, error: linksError } = await adminClient
        .from("short_links")
        .select("owner_id, click_count")
        .in("owner_id", confirmedUserIds);

      if (linksError) {
        console.error("Error fetching link stats:", linksError);
      }

      // Aggregate link counts and clicks per user
      if (linkStats) {
        for (const link of linkStats) {
          if (link.owner_id) {
            linkCountMap.set(link.owner_id, (linkCountMap.get(link.owner_id) || 0) + 1);
            clickCountMap.set(link.owner_id, (clickCountMap.get(link.owner_id) || 0) + link.click_count);
          }
        }
      }
    }

    // Build confirmed clients response
    const clients: ClientData[] = confirmedClientRoles.map((role) => ({
      user_id: role.user_id,
      email: userEmailMap.get(role.user_id) || null,
      role: role.role,
      created_at: role.created_at,
      link_count: linkCountMap.get(role.user_id) || 0,
      total_clicks: clickCountMap.get(role.user_id) || 0,
    }));

    return new Response(
      JSON.stringify({ clients, pendingInvites }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
