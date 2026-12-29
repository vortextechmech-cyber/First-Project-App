import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
import { validateRoundSubmission } from "../_shared/round-validation.js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const authorization = request.headers.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return jsonResponse({ error: "Sign in to save a round." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
    return jsonResponse({ error: "Score saving is not configured." }, 500);
  }

  const userClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) {
    return jsonResponse({ error: "Your session is not valid. Sign in again." }, 401);
  }

  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return jsonResponse({ error: "Request body must be valid JSON." }, 400);
  }

  let summary: ReturnType<typeof validateRoundSubmission>;
  try {
    summary = validateRoundSubmission(input);
  } catch (error) {
    if (error instanceof RangeError) {
      return jsonResponse({ error: error.message }, 400);
    }
    throw error;
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const minuteAgo = new Date(Date.now() - 60_000).toISOString();
  const { count, error: countError } = await userClient
    .from("rounds")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userData.user.id)
    .gte("completed_at", minuteAgo);

  if (countError) {
    console.error("Could not check score submission limit:", JSON.stringify({
      code: countError.code,
      message: countError.message,
      details: countError.details,
      hint: countError.hint
    }));
    return jsonResponse({ error: "Could not check the score submission limit." }, 500);
  }
  if ((count ?? 0) >= 10) {
    return jsonResponse({ error: "Please wait a minute before saving more rounds." }, 429);
  }

  const metadataName = userData.user.user_metadata?.display_name;
  const displayName = typeof metadataName === "string" &&
    /^[a-zA-Z0-9 _-]{2,30}$/.test(metadataName)
    ? metadataName.trim()
    : "Player";

  const { data: savedRound, error: insertError } = await adminClient
    .from("rounds")
    .insert({
      user_id: userData.user.id,
      display_name: displayName,
      ...summary
    })
    .select("id, completed_at")
    .single();

  if (insertError) {
    console.error("Could not save score:", insertError.message);
    return jsonResponse({ error: "Could not save this round." }, 500);
  }

  return jsonResponse({ round: savedRound }, 201);
});
