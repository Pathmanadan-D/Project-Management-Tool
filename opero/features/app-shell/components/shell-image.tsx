"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface ShellImageProps {
  src: string | null;
  name: string;
  className?: string;
}

export function ShellImage({ src, name, className }: ShellImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-xs font-semibold text-foreground",
        className
      )}
    >
      {src && failedSrc !== src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="32px"
          unoptimized
          className="object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        initials || "U"
      )}
    </span>
  );
}
