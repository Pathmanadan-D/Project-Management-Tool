// Mirrors public.create_workspace_invitation.
const LOCAL_PART = "[a-z0-9!#$%&'*+/=?^_`{|}~-]+";
const DOMAIN_LABEL = "[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?";
const EMAIL_PATTERN = new RegExp(
  `^${LOCAL_PART}(\\.${LOCAL_PART})*@(${DOMAIN_LABEL}\\.)+${DOMAIN_LABEL}$`
);

export const INVALID_INVITATION_EMAIL = "Enter a valid email address.";

export function normalizeInvitationEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateInvitationEmail(value: unknown): string | undefined {
  if (typeof value !== "string") return INVALID_INVITATION_EMAIL;
  if (value.length > 320) return INVALID_INVITATION_EMAIL;
  const email = normalizeInvitationEmail(value);
  if (!email) return "Email address is required.";
  if (email.length > 254 || email.split("@")[0].length > 64 || !EMAIL_PATTERN.test(email)) {
    return INVALID_INVITATION_EMAIL;
  }
  return undefined;
}

// Fixed locale and zone keep server and browser output identical.
const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

export function formatInvitationDate(value: string): string {
  return `${DATE_FORMAT.format(new Date(value))} UTC`;
}
