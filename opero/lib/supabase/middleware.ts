import { clearAuthCookiesAtScopes, createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSafeAuthErrorLog } from "@/lib/auth/safe-auth-error-log";
import {
  createMiddlewareCookieWriteStore,
  listMiddlewareCookieWrites,
  mergeMiddlewareCookieWrites,
  mergeMiddlewareResponseHeaders,
  type MiddlewareCookieWriteStore,
} from "@/lib/supabase/middleware-response-cookies";
import {
  applyRememberMeCookieOptions,
  isRememberMeEnabled,
  REMEMBER_ME_COOKIE_NAME,
} from "@/lib/supabase/remember-me";
import {
  getSessionCookieStorageKey,
  listSessionCookieNames,
  shouldClearStaleSessionCookies,
} from "@/lib/supabase/session-cookie-cleanup";
import { classifySessionError } from "@/lib/supabase/session-error-classification";

export type MiddlewareAuthStatus =
  | "authenticated"
  | "unauthenticated"
  | "unavailable";

export interface MiddlewareSessionResult {
  response: NextResponse;
  user: User | null;
  status: MiddlewareAuthStatus;
}

const SESSION_CACHE_HEADERS = ["Cache-Control", "Expires", "Pragma"] as const;

function createMiddlewareResponse(request: NextRequest): NextResponse {
  return NextResponse.next({
    request,
  });
}

function applyAccumulatedResponseState(
  response: NextResponse,
  store: MiddlewareCookieWriteStore
): void {
  listMiddlewareCookieWrites(store).forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  store.headers.forEach((value, key) => {
    response.headers.set(key, value);
  });
}

function writeMiddlewareCookies(
  request: NextRequest,
  store: MiddlewareCookieWriteStore,
  setResponse: (response: NextResponse) => void,
  cookiesToSet: {
    name: string;
    value: string;
    options: Parameters<typeof applyRememberMeCookieOptions>[0];
  }[],
  headers?: Record<string, string>
): void {
  const isPersistent = isRememberMeEnabled(
    request.cookies.get(REMEMBER_ME_COOKIE_NAME)?.value
  );

  const nextCookies = cookiesToSet.map(({ name, value, options }) => ({
    name,
    value,
    options: applyRememberMeCookieOptions(options, isPersistent),
  }));

  nextCookies.forEach(({ name, value }) => {
    request.cookies.set(name, value);
  });

  mergeMiddlewareCookieWrites(store, nextCookies);
  mergeMiddlewareResponseHeaders(store, headers);

  // Recreate the response so refreshed cookies are visible to
  // downstream Server Components and to the browser.
  const response = createMiddlewareResponse(request);
  applyAccumulatedResponseState(response, store);
  setResponse(response);
}

async function clearStaleSessionCookiesIfNeeded(input: {
  request: NextRequest;
  supabaseUrl: string;
  authStatus: MiddlewareAuthStatus;
  store: MiddlewareCookieWriteStore;
  setResponse: (response: NextResponse) => void;
}): Promise<void> {
  const storageKey = getSessionCookieStorageKey(input.supabaseUrl);

  if (!storageKey) {
    return;
  }

  const remainingSessionCookies = listSessionCookieNames(
    input.request.cookies.getAll().map((cookie) => cookie.name),
    storageKey
  );

  if (
    !shouldClearStaleSessionCookies({
      authStatus: input.authStatus,
      remainingSessionCookieCount: remainingSessionCookies.length,
    })
  ) {
    return;
  }

  await clearAuthCookiesAtScopes({
    getAll: () => input.request.cookies.getAll(),
    setAll: (cookiesToSet, headers) => {
      writeMiddlewareCookies(
        input.request,
        input.store,
        input.setResponse,
        cookiesToSet,
        headers
      );
    },
    storageKey,
    scopes: [{ path: "/" }],
  });
}

/**
 * Refresh the Supabase SSR session and validate the caller with getUser().
 *
 * Cookie session data is untrusted. getSession() is not used for authorization.
 * getUser() is a request-time identity check against the Auth server.
 * A revoked refresh token does not by itself end a still-valid access token:
 * if refresh fails but the access token remains inside its real expiry window,
 * auth-js may keep that session and getUser() then validates the remaining
 * access token. Access continues only while Auth still accepts that token.
 * Protected-route redirects are enforced by middleware.ts using this result.
 */
export async function updateSession(
  request: NextRequest
): Promise<MiddlewareSessionResult> {
  let response = createMiddlewareResponse(request);
  const cookieWrites = createMiddlewareCookieWriteStore();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("middleware session update error:", {
      reason: "missing_supabase_config",
    });
    return {
      response,
      user: null,
      status: "unavailable",
    };
  }

  try {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          writeMiddlewareCookies(
            request,
            cookieWrites,
            (nextResponse) => {
              response = nextResponse;
            },
            cookiesToSet,
            headers
          );
        },
      },
    });

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error) {
      const classification = classifySessionError(error);

      if (
        classification === "expected_absence" ||
        classification === "definitive_rejection"
      ) {
        await clearStaleSessionCookiesIfNeeded({
          request,
          supabaseUrl,
          authStatus: "unauthenticated",
          store: cookieWrites,
          setResponse: (nextResponse) => {
            response = nextResponse;
          },
        });

        return {
          response,
          user: null,
          status: "unauthenticated",
        };
      }

      console.error("middleware getUser error:", getSafeAuthErrorLog(error));

      return {
        response,
        user: null,
        status: "unavailable",
      };
    }

    if (!user) {
      await clearStaleSessionCookiesIfNeeded({
        request,
        supabaseUrl,
        authStatus: "unauthenticated",
        store: cookieWrites,
        setResponse: (nextResponse) => {
          response = nextResponse;
        },
      });

      return {
        response,
        user: null,
        status: "unauthenticated",
      };
    }

    return {
      response,
      user,
      status: "authenticated",
    };
  } catch (error) {
    console.error(
      "middleware session update error:",
      getSafeAuthErrorLog(error)
    );

    return {
      response,
      user: null,
      status: "unavailable",
    };
  }
}

export function copySessionState(
  from: NextResponse,
  to: NextResponse
): NextResponse {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });

  SESSION_CACHE_HEADERS.forEach((headerName) => {
    const headerValue = from.headers.get(headerName);

    if (headerValue && !to.headers.has(headerName)) {
      to.headers.set(headerName, headerValue);
    }
  });

  return to;
}
