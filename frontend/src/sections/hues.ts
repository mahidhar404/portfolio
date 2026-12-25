import type { SectionKey } from "@/api/types";

export type Hue = "peacock" | "marigold" | "kumkum" | "leaf" | "rani";

/**
 * The colour a section owns. Keyed by section rather than by position, so a
 * section keeps its colour when the order changes in the admin.
 */
export const SECTION_HUE: Record<SectionKey, Hue> = {
  about: "marigold",
  experience: "marigold",
  education: "leaf",
  skills: "peacock",
  projects: "rani",
  blog: "kumkum",
  certifications: "peacock",
  publications: "rani",
  awards: "marigold",
  languages: "leaf",
  volunteering: "kumkum",
  talks: "peacock",
  interests: "marigold",
  references: "rani",
  contact: "marigold",
};

const CYCLE: readonly Hue[] = ["marigold", "rani", "peacock", "leaf", "kumkum"];

/** Colour for the nth item of a list, so neighbours never match. */
export function hueAt(index: number): Hue {
  return CYCLE[index % CYCLE.length] ?? "marigold";
}
