import type { Metadata } from "next";
import { LegalPageLayout } from "@/components/shared/legal-page-layout";

export const metadata: Metadata = {
  title: "Terms of Service | Opero",
  description: "Terms of Service information for Opero.",
};

export default function TermsOfServicePage() {
  return (
    <LegalPageLayout title="Terms of Service">
      <p>Terms of service will be updated soon.</p>
    </LegalPageLayout>
  );
}
