import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  applyRememberMeCookieOptions,
  isRememberMeEnabled,
  REMEMBER_ME_COOKIE_NAME,
} from "@/lib/supabase/remember-me";

interface CreateClientOptions {
  rememberMe?: boolean;
}

export async function createClient(options?: CreateClientOptions) {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          const isPersistent = isRememberMeEnabled(
            cookieStore.get(REMEMBER_ME_COOKIE_NAME)?.value,
            options?.rememberMe
          );

          try {
            cookiesToSet.forEach(({ name, value, options: cookieOptions }) => {
              cookieStore.set(
                name,
                value,
                applyRememberMeCookieOptions(cookieOptions, isPersistent)
              );
            });
          } catch {
            // Called from a Server Component where cookies cannot be set.
          }
        },
      },
    }
  );
}
