import type { AuthError } from "@supabase/supabase-js";
import { prepareOAuthContinuationAction } from "@/actions/auth/prepare-oauth-continuation";
import { createClient } from "@/lib/supabase/client";

export async function startGoogleSignIn(
  redirectTo: string,
  continueToInvitations: boolean
): Promise<{ error: AuthError | null }> {
  const supabase = createClient();
  if (!continueToInvitations) {
    return supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
  }

  // The continuation is bound to the verifier created by this call.
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) return { error };

  await prepareOAuthContinuationAction().catch(() => undefined);
  window.location.assign(data.url);
  return { error: null };
}
