import { isSectionKey, type Portfolio, type SectionKey } from "@/api/types";

/** One thing the portfolio can prove, and where it says so. */
export interface Fact {
  id: string;
  text: string;
  source: string;
  /** Where on the site to read it in context. */
  to: string;
  /** Extra words to match on that are not shown. */
  also: string;
  /** How much a match counts. Naming a skill proves less than having used it. */
  weight?: number;
}

export interface Hit {
  fact: Fact;
  score: number;
  /** The words of the fact that matched, as they appear in it. */
  matched: string[];
}

export interface Answer {
  hits: Hit[];
  /** Words of the question that appear nowhere in the portfolio. */
  missing: string[];
}

/** The weight of being listed, against 1 for something actually done. */
const LISTED = 0.55;

const STOP = new Set(
  `a about all am an and any are as at be been but by can could did do does ever experience for from
  had has have he her him his how i if in into is it its know me my of on or our she should so some
  tell than that the their them then there these they this to up us use used using was we were what
  when where which who will with worked working would years you your`.split(/\s+/),
);

/** People and résumés use different words for the same thing. */
const SAME: Record<string, string> = {
  evals: "evaluation",
  eval: "evaluation",
  evaluate: "evaluation",
  evaluating: "evaluation",
  benchmarks: "benchmark",
  llms: "llm",
  postgres: "postgresql",
  k8s: "kubernetes",
  js: "javascript",
  ts: "typescript",
  speed: "latency",
  fast: "latency",
  faster: "latency",
  hallucination: "ungrounded",
  hallucinations: "ungrounded",
  hallucinate: "ungrounded",
  finetune: "tune",
  finetuning: "tune",
  bug: "incident",
  bugs: "incident",
  outage: "incident",
  degree: "university",
  studied: "university",
  study: "university",
};

function stem(word: string): string {
  let same = SAME[word] ?? word;
  // The plural goes first, so that both forms meet the same rules after it. Short
  // names such as AWS, and endings such as Redis, status and process, stay whole.
  if (same.length > 3) same = same.replace(/ies$/, "y").replace(/([^isu]|^..i)s$/, "$1");
  if (same.length > 4) same = same.replace(/(?:ation|ing|ed)$/, "");
  return same.length > 3 ? same.replace(/e$/, "") : same;
}

function wordsIn(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9][a-z0-9+#]*/g) ?? [];
}

function termsOf(text: string): string[] {
  return wordsIn(text)
    .filter((word) => !STOP.has(word))
    .map(stem);
}

/** Prose as single sentences, without its Markdown marks. */
function sentencesOf(prose: string): string[] {
  return prose
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>]/g, "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => wordsIn(sentence).length > 3);
}

/** Fields that are plumbing rather than words anybody reads on the page. */
const PLUMBING = /^(slug|icon|level|category|.*(url|logo|image|photo|_type|_date|_scale))$/;

/** Every word an entry shows, however deeply it is nested. */
function everyWordIn(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(everyWordIn).join(" ");
  if (value === null || typeof value !== "object") return "";
  return Object.entries(value)
    .filter(([key]) => !PLUMBING.test(key))
    .map(([, inner]) => everyWordIn(inner))
    .join(" ");
}

const line = (...parts: string[]) => parts.filter(Boolean).join(", ");

/** The rows the About section adds when the owner has chosen to show them. */
function personalFacts(profile: Portfolio["profile"]) {
  return [
    { text: profile.work_authorisation, also: "work authorisation authorization visa permit" },
    { text: profile.nationality, also: "nationality citizen" },
    { text: profile.place_of_birth, also: "place of birth born" },
    { text: profile.date_of_birth, also: "date of birth born age" },
    { text: profile.marital_status, also: "marital status married" },
  ].flatMap(({ text, also }) =>
    text ? [{ text, also, source: profile.full_name, to: "/#about", weight: 0.8 }] : [],
  );
}

type Reader = (data: Portfolio) => Omit<Fact, "id">[];

/**
 * How each section turns into facts. Sections with nothing to quote are left out:
 * contact is a form, and references are other people's words.
 */
const READERS: Partial<Record<SectionKey, Reader>> = {
  about: ({ profile, settings }) =>
    sentencesOf(profile.summary_long || profile.summary_short)
      .map((text) => ({
        text,
        source: profile.full_name,
        to: "/#about",
        also: "",
        weight: 0.8,
      }))
      .concat(settings.show_personal_details ? personalFacts(profile) : []),
  experience: ({ experience }) =>
    experience.flatMap(({ highlights, ...role }) => [
      ...highlights.map((highlight) => ({
        text: highlight.text,
        source: line(role.role, role.company),
        to: "/#experience",
        also: "",
      })),
      {
        text: line(role.role, role.company, role.location),
        source: role.company,
        to: "/#experience",
        also: `${everyWordIn(role)} ${role.is_remote ? "remote" : ""}`,
        weight: LISTED,
      },
    ]),
  projects: ({ projects }) =>
    projects.map((project) => ({
      text: project.summary,
      source: project.title,
      to: `/projects/${project.slug}`,
      also: `${everyWordIn(project)} ${Object.keys(project.metrics ?? {}).join(" ")}`,
    })),
  blog: ({ posts }) =>
    posts.map((post) => ({
      text: post.summary,
      source: post.title,
      to: `/blog/${post.slug}`,
      also: "",
    })),
  skills: ({ skill_categories: categories }) =>
    categories.map((category) => ({
      text: category.skills.map((skill) => skill.name).join(", "),
      source: category.name,
      to: "/#skills",
      also: "",
      weight: LISTED,
    })),
  education: ({ education }) =>
    education.map((entry) => ({
      text: line(entry.degree, entry.institution),
      source: entry.location || entry.institution,
      to: "/#education",
      also: `university ${everyWordIn(entry)}`,
    })),
  certifications: ({ certifications }) =>
    certifications.map((entry) => ({
      text: entry.name,
      source: entry.issuer,
      to: "/#certifications",
      also: "certified certification",
    })),
  languages: ({ languages }) =>
    languages.map((entry) => ({
      text: line(entry.name, entry.level_display),
      source: entry.name,
      to: "/#languages",
      also: `language speak spoken fluent ${entry.notes}`,
    })),
  publications: ({ publications }) =>
    publications.map((entry) => ({
      text: entry.title,
      source: entry.venue || entry.title,
      to: "/#publications",
      also: `paper published ${everyWordIn(entry)}`,
    })),
  awards: ({ awards }) =>
    awards.map((entry) => ({
      text: entry.title,
      source: entry.issuer || entry.title,
      to: "/#awards",
      also: `award prize ${everyWordIn(entry)}`,
    })),
  talks: ({ talks }) =>
    talks.map((entry) => ({
      text: entry.title,
      source: entry.event || entry.title,
      to: "/#talks",
      also: "talk speaker conference",
    })),
  volunteering: ({ volunteering }) =>
    volunteering.map((entry) => ({
      text: line(entry.role, entry.organisation),
      source: entry.organisation,
      to: "/#volunteering",
      also: `volunteer ${everyWordIn(entry)}`,
    })),
  interests: ({ interests, settings }) =>
    settings.show_hobbies
      ? interests.map((entry) => ({
          text: entry.name,
          source: entry.name,
          to: "/#interests",
          also: "hobby hobbies interest",
          weight: LISTED,
        }))
      : [],
};

/**
 * Everything the page shows about the person, one quotable line at a time. Only
 * sections that are switched on are read, so nothing hidden is ever quoted.
 */
export function factsOf(data: Portfolio): Fact[] {
  const { headline, tagline, availability, full_name: name } = data.profile;
  const intro = [headline, tagline, availability]
    .filter(Boolean)
    .map((text) => ({ text, source: name, to: "/", also: "", weight: LISTED }));
  const read = data.section_order.filter(isSectionKey).flatMap((key) => READERS[key]?.(data) ?? []);
  return [...intro, ...read].map((fact, index) => ({ ...fact, id: `fact-${index}` }));
}

const K1 = 1.2;
const B = 0.7;

/**
 * BM25 over the portfolio's own facts, in the browser.
 *
 * It retrieves and never writes: every result is a line from the portfolio, and a
 * question with too little behind it gets no hits rather than a weak one.
 */
export function buildIndex(facts: readonly Fact[]): (question: string) => Answer {
  const documents = facts.map((fact) => termsOf(`${fact.text} ${fact.source} ${fact.also}`));
  const averageLength = documents.reduce((sum, terms) => sum + terms.length, 0) / facts.length || 1;
  const seenIn = new Map<string, number>();
  for (const terms of documents) {
    for (const term of new Set(terms)) seenIn.set(term, (seenIn.get(term) ?? 0) + 1);
  }

  return (question) => {
    const asked = [...new Set(termsOf(question))];
    const known = asked.filter((term) => seenIn.has(term));
    const missing = [...new Set(wordsIn(question))].filter(
      (word) => !STOP.has(word) && !seenIn.has(stem(word)),
    );
    if (known.length === 0 || known.length / asked.length < 0.34) return { hits: [], missing };

    const hits = facts
      .map((fact, index): Hit => {
        const terms = documents[index] ?? [];
        const score = known.reduce((sum, term) => {
          const count = terms.filter((word) => word === term).length;
          if (count === 0) return sum;
          const documentsWith = seenIn.get(term) ?? 0;
          const rarity = Math.log(1 + (facts.length - documentsWith + 0.5) / (documentsWith + 0.5));
          const length = 1 - B + (B * terms.length) / averageLength;
          return sum + (rarity * count * (K1 + 1)) / (count + K1 * length);
        }, 0);
        const matched = [
          ...new Set(
            wordsIn(fact.text).filter((word) => !STOP.has(word) && known.includes(stem(word))),
          ),
        ];
        return { fact, score: score * (fact.weight ?? 1), matched };
      })
      .filter((hit) => hit.score > 0)
      .sort((a, b) => b.score - a.score);

    const best = hits[0]?.score ?? 0;
    return { hits: hits.filter((hit) => hit.score >= best * 0.45).slice(0, 3), missing };
  };
}

/** Questions worth suggesting: featured skills that real work backs up. */
export function suggestionsFrom(data: Portfolio, limit = 4): string[] {
  const shown = data.section_order;
  if (!shown.includes("experience") || !shown.includes("skills")) return [];
  const work = data.experience
    .flatMap((role) => role.highlights.map((highlight) => highlight.text))
    .map(termsOf);
  return data.skill_categories
    .flatMap((category) => category.skills)
    .filter((skill) => skill.is_featured)
    .map((skill) => ({
      name: skill.name.replace(/\s*\(.*\)$/, ""),
      uses: work.filter((terms) => termsOf(skill.name).some((term) => terms.includes(term))).length,
    }))
    .filter((skill) => skill.uses > 0)
    .sort((a, b) => b.uses - a.uses)
    .slice(0, limit)
    .map((skill) => skill.name);
}
