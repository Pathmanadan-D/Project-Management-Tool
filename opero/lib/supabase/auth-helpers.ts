import { redirect } from "next/navigation";
import type { Session, User } from "@supabase/supabase-js";
import { getSafeAuthErrorLog } from "@/lib/auth/safe-auth-error-log";
import { classifySessionError } from "@/lib/supabase/session-error-classification";
import { createClient } from "@/lib/supabase/server";

function shouldLogSessionError(error: unknown): boolean {
  return classifySessionError(error) === "unavailable";
}

export async function getSession(): Promise<Session | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    if (shouldLogSessionError(error)) {
      console.error("getSession error:", getSafeAuthErrorLog(error));
    }

    return null;
  }

  return data.session;
}

export async function getUser(): Promise<User | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    if (shouldLogSessionError(error)) {
      console.error("getUser error:", getSafeAuthErrorLog(error));
    }

    return null;
  }

  return data.user;
}

/**
 * Server-side guard for protected application pages and future data access.
 * Uses trusted getUser() validation and fails closed to /login.
 */
export async function requireAuthenticatedUser(): Promise<User> {
  const user = await getUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}
