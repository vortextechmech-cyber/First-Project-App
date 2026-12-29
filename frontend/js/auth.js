import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js?v=stage6";

let clientPromise = null;

async function getClient() {
  if (!clientPromise) {
    clientPromise = import("https://esm.sh/@supabase/supabase-js@2.49.8")
      .then(({ createClient }) => createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        }
      ));
  }
  return clientPromise;
}

export async function signUpWithEmail(email, password, displayName) {
  const cleanName = displayName.trim();
  if (cleanName.length < 2 || cleanName.length > 30) {
    throw new Error("Display name must be between 2 and 30 characters.");
  }
  if (!/^[a-zA-Z0-9 _-]+$/.test(cleanName)) {
    throw new Error("Display name can use letters, numbers, spaces, hyphen and underscore.");
  }

  const client = await getClient();
  return client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { display_name: cleanName }
    }
  });
}

export async function signInWithEmail(email, password) {
  const client = await getClient();
  return client.auth.signInWithPassword({
    email: email.trim(),
    password
  });
}

export async function signOut() {
  const client = await getClient();
  return client.auth.signOut();
}

export async function getSession() {
  const client = await getClient();
  return client.auth.getSession();
}

export async function subscribeToAuth(callback) {
  const client = await getClient();
  return client.auth.onAuthStateChange((_event, session) => callback(session));
}

export async function saveRound(summary) {
  const client = await getClient();
  const result = await client.functions.invoke("save-round", { body: summary });
  if (!result.error || !(result.error.context instanceof Response)) {
    return result;
  }

  try {
    const body = await result.error.context.clone().json();
    if (typeof body.error === "string") {
      return { ...result, error: new Error(body.error) };
    }
  } catch (error) {
    console.warn("Could not read the score-save error response:", error);
  }
  return result;
}

export async function fetchRounds() {
  const client = await getClient();
  return client
    .from("rounds")
    .select("id, mode, difficulty, score, correct_count, attempted_count, average_response_ms, completed_at")
    .order("completed_at", { ascending: false })
    .limit(500);
}

export async function fetchLeaderboard(mode, difficulty) {
  const client = await getClient();
  return client.rpc("get_leaderboard", {
    p_mode: mode,
    p_difficulty: difficulty
  });
}

export function getDisplayName(session) {
  return session?.user?.user_metadata?.display_name ||
    session?.user?.email?.split("@")[0] ||
    "Player";
}
