"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface ShellImageProps {
  src: string | null;
  // Tried in order when src is missing or fails to load.
  fallbackSrcs?: readonly (string | null)[];
  name: string;
  className?: string;
  alt?: string;
}

export function ShellImage({
  src,
  fallbackSrcs = [],
  name,
  className,
  alt = "",
}: ShellImageProps) {
  // Each failed source is remembered so it is never requested again.
  const [failedSources, setFailedSources] = useState<readonly string[]>([]);
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();
  const imageSrc =
    [src, ...fallbackSrcs].find(
      (candidate): candidate is string =>
        !!candidate && !failedSources.includes(candidate)
    ) ?? null;

  return (
    <span
      aria-hidden={alt && imageSrc ? undefined : "true"}
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-xs font-semibold text-foreground",
        className
      )}
    >
      {imageSrc ? (
        <Image
          key={imageSrc}
          src={imageSrc}
          alt={alt}
          fill
          sizes="32px"
          unoptimized
          // Google-hosted avatars can reject requests that carry a Referer.
          referrerPolicy="no-referrer"
          className="object-cover"
          onError={() =>
            setFailedSources((current) =>
              current.includes(imageSrc) ? current : [...current, imageSrc]
            )
          }
        />
      ) : (
        initials || "U"
      )}
    </span>
  );
}
