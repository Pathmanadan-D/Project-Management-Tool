"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/navbar";

interface AppShellProps {
  children: ReactNode;
}

const AUTH_ROUTE_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
] as const;

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isDashboardRoute(pathname: string): boolean {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

function isLegalRoute(pathname: string): boolean {
  return pathname === "/privacy-policy" || pathname === "/terms-of-service";
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const hideNavbar = isAuthRoute(pathname) || isLegalRoute(pathname);
  const showNavbarThemeToggle = !isDashboardRoute(pathname);

  if (isLegalRoute(pathname)) {
    return children;
  }

  return (
    <>
      {hideNavbar ? null : <Navbar showThemeToggle={showNavbarThemeToggle} />}
      <main className="flex-1">{children}</main>
    </>
  );
}
