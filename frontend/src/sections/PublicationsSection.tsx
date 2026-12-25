import { useTranslation } from "react-i18next";

import { Section } from "@/components/ui/Section";
import { formatYear } from "@/lib/format";

import type { SectionProps } from "./types";

export function PublicationsSection({ data, id, title, eyebrow }: SectionProps) {
  const { t } = useTranslation();
  if (data.publications.length === 0) return null;

  return (
    <Section id={id} title={title} eyebrow={eyebrow}>
      <ol className="space-y-4">
        {data.publications.map((paper) => (
          <li
            key={paper.id}
            className="print-break-inside-avoid rounded-panel bg-surface/90 p-5 border border-rule sm:p-6"
          >
            <h3 className="font-display text-xl leading-snug font-semibold">{paper.title}</h3>
            {paper.authors ? (
              <p className="mt-1 text-[0.98rem] text-muted">{paper.authors}</p>
            ) : null}
            <p className="tabular mt-1 text-[0.95rem] text-muted">
              {[paper.venue, formatYear(paper.date)].filter(Boolean).join(" · ")}
            </p>
            {paper.abstract ? (
              <p className="mt-2 max-w-[70ch] text-[0.98rem] leading-relaxed text-muted">
                {paper.abstract}
              </p>
            ) : null}
            <div className="mt-2 flex flex-wrap gap-4 text-[0.98rem]">
              {paper.url ? (
                <a
                  href={paper.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-brand hover:underline"
                >
                  {t("common.readPaper")} →
                </a>
              ) : null}
              {paper.doi ? (
                <span className="text-[0.95rem] text-muted">DOI: {paper.doi}</span>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
