import type { CookieWriteOptions } from "@/lib/supabase/remember-me";

export type MiddlewareCookieWrite = {
  name: string;
  value: string;
  options: CookieWriteOptions;
};

export type MiddlewareCookieWriteStore = {
  cookies: Map<string, MiddlewareCookieWrite>;
  headers: Map<string, string>;
};

export function createMiddlewareCookieWriteStore(): MiddlewareCookieWriteStore {
  return {
    cookies: new Map<string, MiddlewareCookieWrite>(),
    headers: new Map<string, string>(),
  };
}

export function getMiddlewareCookieIdentity(
  name: string,
  options: CookieWriteOptions
): string {
  const path = options.path ?? "/";
  const domain = options.domain ?? "";

  return `${name}\n${domain}\n${path}`;
}

export function mergeMiddlewareCookieWrites(
  store: MiddlewareCookieWriteStore,
  cookiesToSet: readonly MiddlewareCookieWrite[]
): void {
  cookiesToSet.forEach((cookie) => {
    const identity = getMiddlewareCookieIdentity(cookie.name, cookie.options);
    store.cookies.delete(identity);
    store.cookies.set(identity, {
      name: cookie.name,
      value: cookie.value,
      options: { ...cookie.options },
    });
  });
}

export function mergeMiddlewareResponseHeaders(
  store: MiddlewareCookieWriteStore,
  headers?: Record<string, string>
): void {
  if (!headers) {
    return;
  }

  Object.entries(headers).forEach(([key, value]) => {
    store.headers.set(key, value);
  });
}

export function listMiddlewareCookieWrites(
  store: MiddlewareCookieWriteStore
): MiddlewareCookieWrite[] {
  return Array.from(store.cookies.values());
}
