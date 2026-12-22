import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/app/(auth)/forgot-password/forgot-password-form";
import { getUser } from "@/lib/supabase/auth-helpers";

export default async function ForgotPasswordPage() {
  const user = await getUser();

  if (user) {
    redirect("/dashboard");
  }

  return <ForgotPasswordForm />;
}
