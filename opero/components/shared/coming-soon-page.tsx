import type { LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";

interface ComingSoonPageProps {
  title: string;
  icon: LucideIcon;
  heading: string;
  description: string;
}

export function ComingSoonPage({
  title,
  icon,
  heading,
  description,
}: ComingSoonPageProps) {
  return (
    <div className="min-h-full bg-secondary p-4 text-foreground sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <EmptyState
          className="mt-6"
          icon={icon}
          title={heading}
          description={description}
        />
      </div>
    </div>
  );
}
