import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

interface AuthCardProps {
  children: ReactNode;
}

export function AuthCard({ children }: AuthCardProps) {
  return (
    <Card className="border-border bg-card px-2 py-6 shadow-sm">{children}</Card>
  );
}
