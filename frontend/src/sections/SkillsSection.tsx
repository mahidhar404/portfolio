import { Section } from "@/components/ui/Section";
import { cn } from "@/lib/cn";

import { hueAt } from "./hues";
import type { SectionProps } from "./types";

/** Proficiency 1–5 as five steps. The number is in the label, so colour is optional. */
function ProficiencyMeter({ value, label }: { value: number; label: string }) {
  return (
    <span className="mt-1.5 flex gap-1" role="img" aria-label={`${label}: ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          aria-hidden="true"
          className={cn("h-[3px] flex-1 rounded-full", step <= value ? "bg-hue" : "bg-rule")}
        />
      ))}
    </span>
  );
}

export function SkillsSection({ data, id, title, eyebrow }: SectionProps) {
  const categories = data.skill_categories.filter((category) => category.skills.length > 0);
  if (categories.length === 0) return null;

  return (
    <Section id={id} title={title} eyebrow={eyebrow}>
      <div className="rounded-panel border border-rule bg-surface/90 px-5 backdrop-blur-sm sm:px-6">
        <div className="divide-y divide-rule">
          {categories.map((category, index) => (
            <div
              key={category.id}
              data-hue={hueAt(index)}
              className="print-break-inside-avoid grid gap-x-8 gap-y-4 py-7 sm:grid-cols-[12rem_minmax(0,1fr)]"
            >
              <h3 className="font-display text-xl leading-tight font-bold text-hue-deep">
                {category.name}
              </h3>
              <ul className="grid gap-x-8 gap-y-3.5 md:grid-cols-2">
                {category.skills.map((skill) => (
                  <li key={skill.id}>
                    <span>{skill.name}</span>
                    <ProficiencyMeter value={skill.proficiency} label={skill.name} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
