import type { ReactNode } from "react";

import { isSectionKey } from "@/api/types";
import { cn } from "@/lib/cn";
import { SECTION_HUE } from "@/sections/hues";

interface SectionProps {
  id: string;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  className?: string;
}

/** The shared wrapper every resume section renders inside. */
export function Section({ id, title, eyebrow, children, className }: SectionProps) {
  return (
    <section
      id={id}
      data-hue={isSectionKey(id) ? SECTION_HUE[id] : "marigold"}
      aria-labelledby={`${id}-heading`}
      className={cn("mx-auto max-w-7xl scroll-mt-16 px-5 py-16 md:py-28", className)}
    >
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <header className="lg:sticky lg:top-24 lg:self-start">
          <h2
            id={`${id}-heading`}
            className="font-display text-4xl leading-none font-extrabold text-balance md:text-5xl lg:text-[2.6rem]"
          >
            {title}
          </h2>
          {eyebrow ? <p className="mt-2 text-hue-deep">{eyebrow}</p> : null}
        </header>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
