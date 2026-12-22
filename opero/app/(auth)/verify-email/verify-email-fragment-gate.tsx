"use client";

import { useLayoutEffect } from "react";

interface VerifyEmailFragmentGateProps {
  children: React.ReactNode;
}

const FRAGMENT_CLEANUP_SCRIPT =
  'if(window.location.hash){window.location.replace("/verify-email/clear-fragment");}';

function hasUntrustedFragment(): boolean {
  return window.location.hash.replace(/^#/, "").length > 0;
}

/**
 * URL fragments are not sent to the server. Provider error fragments must
 * never leave a previous success marker visible, and must not be treated as
 * proof of verification.
 */
export function VerifyEmailFragmentGate({
  children,
}: VerifyEmailFragmentGateProps) {
  useLayoutEffect(() => {
    if (!hasUntrustedFragment()) {
      return;
    }

    window.location.replace("/verify-email/clear-fragment");
  }, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: FRAGMENT_CLEANUP_SCRIPT }} />
      {children}
    </>
  );
}
