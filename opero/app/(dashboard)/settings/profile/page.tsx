import { ErrorState } from "@/components/shared/error-state";
import { ProfileSettings } from "@/features/profile/components/profile-settings";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-helpers";
import { getOwnProfileSettings } from "@/services/supabase/profile";

export const dynamic = "force-dynamic";

export default async function ProfileSettingsPage() {
  await requireAuthenticatedUser();
  const profile = await getOwnProfileSettings();

  if (!profile.success) {
    return (
      <div className="min-h-full bg-secondary p-4 sm:p-6 lg:p-8">
        <ErrorState
          code="500"
          title="Profile unavailable"
          description={profile.error}
        />
      </div>
    );
  }

  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      <ProfileSettings profile={profile.data} />
    </div>
  );
}
