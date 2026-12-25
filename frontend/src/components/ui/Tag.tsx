import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export function Tag({
  children,
  active = false,
  className,
}: {
  children: ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2.5 py-0.5 text-[0.95rem]",
        active ? "bg-hue-soft text-hue-deep" : "bg-raised text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
