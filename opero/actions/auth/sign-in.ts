"use server";

import { createClient } from "@/lib/supabase/server";

interface SignInInput {
  email: string;
  password: string;
}

type SignInResult =
  | { success: true }
  | { success: false; error: string };

const INVALID_CREDENTIALS_ERROR =
  "Invalid email or password. Please try again.";
const EMAIL_NOT_VERIFIED_ERROR =
  "Please verify your email before signing in.";
const GENERIC_SIGN_IN_ERROR = "Failed to sign in. Please try again.";

function isEmailNotVerified(message: string, code?: string): boolean {
  const normalizedCode = code?.toLowerCase();
  const normalizedMessage = message.toLowerCase();

  return (
    normalizedCode === "email_not_confirmed" ||
    normalizedMessage.includes("email not confirmed") ||
    normalizedMessage.includes("email not verified")
  );
}

function isInvalidCredentials(message: string, code?: string): boolean {
  const normalizedCode = code?.toLowerCase();
  const normalizedMessage = message.toLowerCase();

  return (
    normalizedCode === "invalid_credentials" ||
    normalizedMessage.includes("invalid login credentials") ||
    normalizedMessage.includes("invalid email or password")
  );
}

export async function signInAction(
  input: SignInInput
): Promise<SignInResult> {
  const email = input.email.trim();
  const password = input.password;

  if (!email || !password) {
    return {
      success: false,
      error: INVALID_CREDENTIALS_ERROR,
    };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error("signInAction error:", error);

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

      return {
        success: false,
        error: GENERIC_SIGN_IN_ERROR,
      };
    }

    return { success: true };
  } catch (error) {
    console.error("signInAction error:", error);

    return {
      success: false,
      error: GENERIC_SIGN_IN_ERROR,
    };
  }
}
