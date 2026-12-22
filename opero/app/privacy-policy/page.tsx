import type { Metadata } from "next";
import { LegalPageLayout } from "@/components/shared/legal-page-layout";

export const metadata: Metadata = {
  title: "Privacy Policy | Opero",
  description: "Privacy Policy information for Opero.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout title="Privacy Policy">
      <p>This privacy policy will be updated soon.</p>
    </LegalPageLayout>
  );
}
