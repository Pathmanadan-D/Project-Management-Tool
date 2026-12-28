"use server";

import { cookies } from "next/headers";
import { getSafeAuthErrorLog } from "@/lib/auth/safe-auth-error-log";
import { getSafeReturnDestination } from "@/lib/auth/safe-return-destination";
import { createClient } from "@/lib/supabase/server";
import {
  getRememberMePreferenceCookieOptions,
  REMEMBER_ME_COOKIE_NAME,
} from "@/lib/supabase/remember-me";

interface SignInInput {
  email: string;
  password: string;
  rememberMe: boolean;
  returnDestination?: unknown;
}

type SignInResult =
  | { success: true; redirectTo: string }
  | { success: false; error: string };

const INVALID_CREDENTIALS_ERROR =
  "Invalid email or password. Please try again.";
const EMAIL_NOT_VERIFIED_ERROR =
  "Please verify your email before signing in.";
const GENERIC_SIGN_IN_ERROR = "Something went wrong. Please try again.";

function isEmailNotVerified(message: string, code?: string): boolean {
  const normalizedCode = code?.toLowerCase();
  const normalizedMessage = message.toLowerCase();

  return (
    normalizedCode === "email_not_confirmed" ||
    normalizedMessage.includes("email not confirmed") ||
    normalizedMessage.includes("email not verified") ||
    normalizedMessage.includes("confirm your email")
  );
}

function isInvalidCredentials(message: string, code?: string): boolean {
  const normalizedCode = code?.toLowerCase();
  const normalizedMessage = message.toLowerCase();

  return (
    normalizedCode === "invalid_credentials" ||
    normalizedCode === "user_not_found" ||
    normalizedMessage.includes("invalid login credentials") ||
    normalizedMessage.includes("invalid email or password") ||
    normalizedMessage.includes("user not found")
  );
}

export async function signInAction(
  input: SignInInput
): Promise<SignInResult> {
  const email = input.email.trim();
  const password = input.password;
  const rememberMe = input.rememberMe === true;

  if (!email || !password) {
    return {
      success: false,
      error: INVALID_CREDENTIALS_ERROR,
    };
  }

  try {
    const supabase = await createClient({ rememberMe });
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error("signInAction error:", getSafeAuthErrorLog(error));

      if (isEmailNotVerified(error.message, error.code)) {
        return {
          success: false,
          error: EMAIL_NOT_VERIFIED_ERROR,
        };
      }

      if (isInvalidCredentials(error.message, error.code)) {
        return {
          success: false,
          error: INVALID_CREDENTIALS_ERROR,
        };
      }

      // Network failures and any other unexpected Auth errors share one safe message.
      return {
        success: false,
        error: GENERIC_SIGN_IN_ERROR,
      };
    }

    const cookieStore = await cookies();
    cookieStore.set(
      REMEMBER_ME_COOKIE_NAME,
      rememberMe ? "true" : "false",
      getRememberMePreferenceCookieOptions(rememberMe)
    );

    return {
      success: true,
      redirectTo: getSafeReturnDestination(input.returnDestination),
    };
  } catch (error) {
    console.error("signInAction error:", getSafeAuthErrorLog(error));

    return {
      success: false,
      error: GENERIC_SIGN_IN_ERROR,
    };
  }
}
