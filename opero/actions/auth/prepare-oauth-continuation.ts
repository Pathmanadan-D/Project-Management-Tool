"use server";

import { bindInvitationContinuation } from "@/lib/auth/invitation-continuation";

export async function prepareOAuthContinuationAction(): Promise<void> {
  await bindInvitationContinuation("oauth", true);
}
