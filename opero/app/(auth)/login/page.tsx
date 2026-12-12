import { redirect } from "next/navigation";
import { LoginForm } from "@/app/(auth)/login/login-form";
import { getUser } from "@/lib/supabase/auth-helpers";

export default async function LoginPage() {
  const user = await getUser();

  if (user) {
    redirect("/dashboard");
  }

  return <LoginForm />;
}
