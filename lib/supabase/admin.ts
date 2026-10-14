import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Supabase client authenticated with the project's secret key. It bypasses row level
 * security, so it is used only for the one thing the publishable key cannot do: creating
 * auth users on an admin's behalf. "server-only" makes the build fail if any client
 * component imports this file, and the key has no NEXT_PUBLIC_ prefix, so it never
 * reaches a browser.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error(
      "SUPABASE_SECRET_KEY is not set. Add it to .env.local (server-only, no NEXT_PUBLIC_ prefix) to let admins create accounts."
    );
  }
  return createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
