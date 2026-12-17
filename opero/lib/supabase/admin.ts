import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Strictly server-only Supabase client using the service role key.
 *
 * Use only for trusted recovery grant RPCs
 * (create_password_recovery_grant / consume_password_recovery_grant / cleanup).
 *
 * Never use this client for:
 * - password updates (updateUser / admin.updateUserById)
 * - browser or client-component code
 * - ordinary user Auth session work
 */
export function createAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    throw new Error("Missing Supabase admin credentials");
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
