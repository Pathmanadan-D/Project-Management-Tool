export const REMEMBER_ME_COOKIE_NAME = "opero-remember-me";

export const REMEMBER_ME_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

export interface CookieWriteOptions {
  path?: string;
  sameSite?: boolean | "lax" | "strict" | "none";
  httpOnly?: boolean;
  secure?: boolean;
  maxAge?: number;
  expires?: Date;
  domain?: string;
  priority?: "low" | "medium" | "high";
}

export function isRememberMeEnabled(
  rememberMePreference: string | undefined,
  explicitRememberMe?: boolean
): boolean {
  if (explicitRememberMe !== undefined) {
    return explicitRememberMe;
  }

  return rememberMePreference !== "false";
}

export function applyRememberMeCookieOptions(
  options: CookieWriteOptions,
  isPersistent: boolean
): CookieWriteOptions {
  const cookieOptions: CookieWriteOptions = { ...options };

  // Cookie deletions must keep maxAge: 0 so the browser removes them.
  if (!isPersistent && cookieOptions.maxAge !== 0) {
    delete cookieOptions.maxAge;
    delete cookieOptions.expires;
  }

  return cookieOptions;
}

export function getRememberMePreferenceCookieOptions(
  rememberMe: boolean
): CookieWriteOptions {
  const cookieOptions: CookieWriteOptions = {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  };

  if (rememberMe) {
    cookieOptions.maxAge = REMEMBER_ME_COOKIE_MAX_AGE_SECONDS;
  }

  return cookieOptions;
}

export function getClearedRememberMePreferenceCookieOptions(): CookieWriteOptions {
  return {
    ...getRememberMePreferenceCookieOptions(false),
    maxAge: 0,
  };
}
