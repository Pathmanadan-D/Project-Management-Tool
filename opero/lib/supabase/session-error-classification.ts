export type SessionErrorCategory =
  | "expected_absence"
  | "definitive_rejection"
  | "unavailable";

const RETRYABLE_STATUS_CODES = new Set<number>([
  0, 500, 501, 502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529,
  530,
]);

const RATE_LIMIT_CODES = new Set<string>([
  "over_request_rate_limit",
  "over_email_send_rate_limit",
  "over_sms_send_rate_limit",
]);

const DEFINITIVE_REJECTION_CODES = new Set<string>([
  "bad_jwt",
  "invalid_jwt",
  "session_expired",
  "session_not_found",
  "user_not_found",
  "refresh_token_not_found",
  "refresh_token_already_used",
]);

type SessionErrorFields = {
  name?: string;
  code?: string;
  status?: number;
};

function readErrorField(error: object, key: string): unknown {
  try {
    return (error as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
}

function readSessionErrorFields(error: unknown): SessionErrorFields {
  if (!error || typeof error !== "object") {
    return {};
  }

  const name = readErrorField(error, "name");
  const code = readErrorField(error, "code");
  const status = readErrorField(error, "status");

  return {
    name: typeof name === "string" ? name : undefined,
    code: typeof code === "string" ? code.toLowerCase() : undefined,
    status: typeof status === "number" ? status : undefined,
  };
}

function isRetryableOrRateLimited(fields: SessionErrorFields): boolean {
  if (fields.name === "AuthRetryableFetchError") {
    return true;
  }

  if (fields.status !== undefined && RETRYABLE_STATUS_CODES.has(fields.status)) {
    return true;
  }

  if (fields.status !== undefined && fields.status >= 500) {
    return true;
  }

  if (fields.status === 429) {
    return true;
  }

  return fields.code !== undefined && RATE_LIMIT_CODES.has(fields.code);
}

/**
 * Classify Auth session errors without treating generic validation failures,
 * retryable outages, or rate limits as definitive session rejection.
 *
 * The live `validation_failed` / "Refresh token is not valid" case remains
 * unavailable because getUser() does not expose refresh-operation context.
 */
export function classifySessionError(error: unknown): SessionErrorCategory {
  try {
    const fields = readSessionErrorFields(error);

    if (isRetryableOrRateLimited(fields)) {
      return "unavailable";
    }

    if (fields.name === "AuthSessionMissingError") {
      return "expected_absence";
    }

    if (fields.code !== undefined && DEFINITIVE_REJECTION_CODES.has(fields.code)) {
      return "definitive_rejection";
    }

    if (fields.name === "AuthInvalidJwtError") {
      return "definitive_rejection";
    }

    return "unavailable";
  } catch {
    return "unavailable";
  }
}

export function isExpectedSessionAbsence(error: unknown): boolean {
  return classifySessionError(error) === "expected_absence";
}

export function isDefinitiveSessionRejection(error: unknown): boolean {
  return classifySessionError(error) === "definitive_rejection";
}
