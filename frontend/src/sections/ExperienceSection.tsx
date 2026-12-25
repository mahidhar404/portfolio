import { useTranslation } from "react-i18next";

import { Card } from "@/components/ui/Card";
import { Figures } from "@/components/ui/Figures";
import { Markdown } from "@/components/ui/Markdown";
import { Section } from "@/components/ui/Section";
import { Tag } from "@/components/ui/Tag";
import { formatDuration, formatRange } from "@/lib/format";

import { hueAt } from "./hues";
import type { SectionProps } from "./types";

export function ExperienceSection({ data, id, title, eyebrow }: SectionProps) {
  const { t, i18n } = useTranslation();
  if (data.experience.length === 0) return null;

  return (
    <Section id={id} title={title} eyebrow={eyebrow}>
      <ol className="space-y-5">
        {data.experience.map((role, index) => (
          <li key={role.id} data-hue={hueAt(index)} className="print-break-inside-avoid">
            <Card>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h3 className="font-display text-3xl leading-tight font-bold">{role.role}</h3>
                <p className="tabular text-muted">
                  {formatRange(role.start_date, role.end_date, t("common.present"), i18n.language)}
                  {(() => {
                    const duration = formatDuration(role.start_date, role.end_date, {
                      year: t("common.year"),
                      years: t("common.years"),
                      month: t("common.month"),
                      months: t("common.months"),
                    });
                    return duration ? ` · ${duration}` : "";
                  })()}
                </p>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
                {role.company_url ? (
                  <a
                    href={role.company_url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-bold text-ink underline-offset-2 hover:underline"
                  >
                    {role.company}
                  </a>
                ) : (
                  <span className="font-bold text-ink">{role.company}</span>
                )}
                {role.employment_type_display ? (
                  <span>· {role.employment_type_display}</span>
                ) : null}
                {role.location ? <span>· {role.location}</span> : null}
                {role.is_remote ? <span>· {t("common.remote")}</span> : null}
              </div>

              {role.description ? <Markdown className="mt-3">{role.description}</Markdown> : null}

              {role.highlights.length > 0 ? (
                <ul className="mt-5 space-y-4">
                  {role.highlights.map((highlight) => (
                    <li
                      key={highlight.id}
                      className="max-w-[72ch] border-l-2 border-rule pl-4 leading-snug text-muted"
                    >
                      <Figures>{highlight.text}</Figures>
                    </li>
                  ))}
                </ul>
              ) : null}

              {role.skills.length > 0 ? (
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {role.skills.map((skill) => (
                    <Tag key={skill.id}>{skill.name}</Tag>
                  ))}
                </div>
              ) : null}
            </Card>
          </li>
        ))}
      </ol>
    </Section>
  );
}
