import { redirect } from "next/navigation";
import { LoginForm } from "@/app/(auth)/login/login-form";
import { getSafeReturnDestination } from "@/lib/auth/safe-return-destination";
import { getUser } from "@/lib/supabase/auth-helpers";

interface LoginPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getUser();
  const params = await searchParams;
  const returnDestination = getSafeReturnDestination(params.next);

  if (user) {
    redirect(returnDestination);
  }

  return <LoginForm returnDestination={returnDestination} />;
}
