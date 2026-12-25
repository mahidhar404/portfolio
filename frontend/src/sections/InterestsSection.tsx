import { Section } from "@/components/ui/Section";

import type { SectionProps } from "./types";

export function InterestsSection({ data, id, title, eyebrow }: SectionProps) {
  if (!data.settings.show_hobbies || data.interests.length === 0) return null;

  return (
    <Section id={id} title={title} eyebrow={eyebrow}>
      <ul className="flex flex-wrap gap-2.5">
        {data.interests.map((interest) => (
          <li
            key={interest.id}
            className="rounded-2xl bg-hue-soft px-5 py-2.5 font-display text-lg font-medium text-hue-deep"
          >
            {interest.name}
          </li>
        ))}
      </ul>
    </Section>
  );
}
