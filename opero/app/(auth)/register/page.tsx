import { redirect } from "next/navigation";
import { RegisterForm } from "@/app/(auth)/register/register-form";
import { INVITATIONS_PATH } from "@/constants/invitations";
import { isInvitationDestination } from "@/lib/auth/invitation-continuation";
import { getUser } from "@/lib/supabase/auth-helpers";

interface RegisterPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const user = await getUser();
  const continueToInvitations = isInvitationDestination((await searchParams).next);

  if (user) {
    redirect(continueToInvitations ? INVITATIONS_PATH : "/dashboard");
  }

  return <RegisterForm continueToInvitations={continueToInvitations} />;
}
