import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export interface RecoveryGrantConsumeResult {
  ok: boolean;
  code: string;
  jti: string | null;
  user_id: string | null;
  session_id: string | null;
  expires_at: string | null;
  consumed_at: string | null;
  created_at: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function parseConsumeResult(value: unknown): RecoveryGrantConsumeResult | null {
  if (!isRecord(value)) {
    return null;
  }

  if (typeof value.ok !== "boolean" || typeof value.code !== "string") {
    return null;
  }

  return {
    ok: value.ok,
    code: value.code,
    jti: asNullableString(value.jti),
    user_id: asNullableString(value.user_id),
    session_id: asNullableString(value.session_id),
    expires_at: asNullableString(value.expires_at),
    consumed_at: asNullableString(value.consumed_at),
    created_at: asNullableString(value.created_at),
  };
}

/**
 * Create a single-use recovery grant via the trusted SECURITY DEFINER RPC.
 * Service-role admin client only — never call from browser code.
 */
export async function createRecoveryGrant(input: {
  jti: string;
  userId: string;
  sessionId: string;
  expiresAt: Date;
}): Promise<{ success: true } | { success: false; reason: "RPC_ERROR" }> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.rpc("create_password_recovery_grant", {
      p_jti: input.jti,
      p_user_id: input.userId,
      p_session_id: input.sessionId,
      p_expires_at: input.expiresAt.toISOString(),
    });

    if (error) {
      console.error("createRecoveryGrant error:", {
        code: error.code,
        name: error.name,
      });
      return { success: false, reason: "RPC_ERROR" };
    }

    return { success: true };
  } catch (error) {
    console.error("createRecoveryGrant error: unexpected failure", {
      name: error instanceof Error ? error.name : "unknown",
    });
    return { success: false, reason: "RPC_ERROR" };
  }
}

export type RecoveryGrantInspectCode =
  | "ACTIVE"
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "USER_MISMATCH"
  | "SESSION_MISMATCH"
  | "ALREADY_CONSUMED"
  | "EXPIRED"
  | "RPC_ERROR";

const KNOWN_INSPECT_CODES = new Set<string>([
  "ACTIVE",
  "INVALID_INPUT",
  "NOT_FOUND",
  "USER_MISMATCH",
  "SESSION_MISMATCH",
  "ALREADY_CONSUMED",
  "EXPIRED",
]);

/**
 * Read-only grant status check. Does not consume or modify the grant.
 * Service-role admin client only — never call from browser code.
 */
export async function inspectRecoveryGrant(input: {
  jti: string;
  userId: string;
  sessionId: string;
}): Promise<{ code: RecoveryGrantInspectCode }> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("inspect_password_recovery_grant", {
      p_jti: input.jti,
      p_user_id: input.userId,
      p_session_id: input.sessionId,
    });

    if (error) {
      console.error("inspectRecoveryGrant error:", {
        code: error.code,
        name: error.name,
      });
      return { code: "RPC_ERROR" };
    }

    if (typeof data !== "string" || !KNOWN_INSPECT_CODES.has(data)) {
      console.error("inspectRecoveryGrant error: unexpected RPC result");
      return { code: "RPC_ERROR" };
    }

    return { code: data as Exclude<RecoveryGrantInspectCode, "RPC_ERROR"> };
  } catch (error) {
    console.error("inspectRecoveryGrant error: unexpected failure", {
      name: error instanceof Error ? error.name : "unknown",
    });
    return { code: "RPC_ERROR" };
  }
}

/**
 * Atomically consume a recovery grant. Proceed only when ok === true and
 * code === "CONSUMED".
 */
export async function consumeRecoveryGrant(input: {
  jti: string;
  userId: string;
  sessionId: string;
}): Promise<
  | { ok: true; code: "CONSUMED" }
  | { ok: false; code: string }
> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_password_recovery_grant", {
      p_jti: input.jti,
      p_user_id: input.userId,
      p_session_id: input.sessionId,
    });

    if (error) {
      console.error("consumeRecoveryGrant error:", {
        code: error.code,
        name: error.name,
      });
      return { ok: false, code: "RPC_ERROR" };
    }

    const parsed = parseConsumeResult(data);

    if (!parsed) {
      console.error("consumeRecoveryGrant error: malformed RPC result");
      return { ok: false, code: "RPC_ERROR" };
    }

    if (parsed.ok === true && parsed.code === "CONSUMED") {
      return { ok: true, code: "CONSUMED" };
    }

    return {
      ok: false,
      code: parsed.code || "RPC_ERROR",
    };
  } catch (error) {
    console.error("consumeRecoveryGrant error: unexpected failure", {
      name: error instanceof Error ? error.name : "unknown",
    });
    return { ok: false, code: "RPC_ERROR" };
  }
}
