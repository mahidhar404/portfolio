import { Section } from "@/components/ui/Section";
import { cn } from "@/lib/cn";

import type { SectionProps } from "./types";

/** The CEFR ladder. "native" sits above C2. */
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "native"] as const;

function CefrScale({ level, name }: { level: string; name: string }) {
  const reached = LEVELS.findIndex((step) => step === level);
  return (
    <div
      className="flex gap-1"
      role="img"
      aria-label={`${name}: level ${level} of ${LEVELS.length} on the CEFR scale`}
    >
      {LEVELS.map((step, index) => (
        <span
          key={step}
          aria-hidden="true"
          className={cn("h-1 flex-1 rounded-full", index <= reached ? "bg-hue" : "bg-rule")}
        />
      ))}
    </div>
  );
}

export function LanguagesSection({ data, id, title, eyebrow }: SectionProps) {
  if (data.languages.length === 0) return null;

  return (
    <Section id={id} title={title} eyebrow={eyebrow}>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.languages.map((language) => (
          <li
            key={language.id}
            className="print-break-inside-avoid space-y-3 rounded-panel bg-surface/90 p-5 border border-rule"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-xl font-semibold">{language.name}</h3>
              <span className="text-[0.95rem] text-muted">{language.level_display}</span>
            </div>
            <CefrScale level={language.level} name={language.name} />
            {language.notes ? <p className="text-[0.95rem] text-muted">{language.notes}</p> : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}
