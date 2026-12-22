import { redirect } from "next/navigation";
import { RegisterForm } from "@/app/(auth)/register/register-form";
import { getUser } from "@/lib/supabase/auth-helpers";

export default async function RegisterPage() {
  const user = await getUser();

  if (user) {
    redirect("/dashboard");
  }

  return <RegisterForm />;
}
