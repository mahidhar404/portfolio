import { useTranslation } from "react-i18next";

import { Section } from "@/components/ui/Section";
import { formatRange } from "@/lib/format";

import type { SectionProps } from "./types";

export function VolunteeringSection({ data, id, title, eyebrow }: SectionProps) {
  const { t, i18n } = useTranslation();
  if (data.volunteering.length === 0) return null;

  return (
    <Section id={id} title={title} eyebrow={eyebrow}>
      <ul className="space-y-4">
        {data.volunteering.map((entry) => (
          <li
            key={entry.id}
            className="print-break-inside-avoid rounded-panel bg-surface/90 p-5 border border-rule sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="font-display text-xl font-semibold">
                {entry.role ? `${entry.role} · ` : ""}
                <span className="font-normal text-muted">{entry.organisation}</span>
              </h3>
              <span className="tabular text-[0.95rem] text-muted">
                {formatRange(entry.start_date, entry.end_date, t("common.present"), i18n.language)}
              </span>
            </div>
            {entry.description ? (
              <p className="mt-2 max-w-[70ch] text-[0.98rem] leading-relaxed text-muted">
                {entry.description}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}
