import "server-only";

import { INVITATIONS_PATH } from "@/constants/invitations";
import type { InvitationEmailDelivery } from "@/types/invitation";

const EMAILJS_SEND_URL = "https://api.emailjs.com/api/v1.0/email/send";
const SEND_TIMEOUT_MS = 10_000;

interface InvitationEmailInput {
  toEmail: string;
  workspaceName: string;
  inviterName: string;
}

function env(name: string): string {
  return process.env[name]?.trim() ?? "";
}

function trustedInvitationUrl(): string | null {
  try {
    const site = new URL(env("NEXT_PUBLIC_SITE_URL"));
    const local = site.hostname === "localhost" || site.hostname === "127.0.0.1";
    if (site.protocol !== "https:" && !(site.protocol === "http:" && local)) return null;
    if (site.username || site.password) return null;
    return new URL(INVITATIONS_PATH, site.origin).toString();
  } catch {
    return null;
  }
}

// EmailJS escapes {{variables}}. Also strip markup and control characters so
// user-chosen names stay plain text in the subject and body.
function plainText(value: string): string {
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f<>{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, 80).join("") || "Opero";
}

function logFailure(code: string, status?: number): void {
  console.error("invitation email error:", status ? { code, status } : { code });
}

// Single attempt. Callers must pass values from an authorized, saved invitation.
export async function sendInvitationEmail(
  input: InvitationEmailInput
): Promise<InvitationEmailDelivery> {
  const serviceId = env("EMAILJS_SERVICE_ID");
  const templateId = env("EMAILJS_TEMPLATE_ID");
  const publicKey = env("EMAILJS_PUBLIC_KEY");
  const privateKey = env("EMAILJS_PRIVATE_KEY");
  const invitationUrl = trustedInvitationUrl();

  if (!serviceId || !templateId || !publicKey || !privateKey || !invitationUrl) {
    logFailure("not_configured");
    return "failed";
  }

  try {
    const response = await fetch(EMAILJS_SEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        accessToken: privateKey,
        template_params: {
          to_email: input.toEmail,
          workspace_name: plainText(input.workspaceName),
          inviter_name: plainText(input.inviterName),
          invitation_url: invitationUrl,
        },
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });

    await response.body?.cancel().catch(() => undefined);
    if (response.ok) return "sent";
    logFailure("provider_rejected", response.status);
    return "failed";
  } catch (error) {
    const timedOut =
      error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    logFailure(timedOut ? "timeout" : "network_error");
    // The provider may have received the request before the connection failed.
    return "unconfirmed";
  }
}
