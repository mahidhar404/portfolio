import { describe, expect, it } from "vitest";

import { makePortfolio } from "@/test/fixtures";

import { buildIndex, factsOf, suggestionsFrom, type Fact } from "../search";

function fact(id: string, text: string, extra: Partial<Fact> = {}): Fact {
  return { id, text, source: "Somewhere", to: "/", also: "", ...extra };
}

const FACTS = [
  fact("latency", "Reduced p95 query latency by 47% on the serving stack"),
  fact("grounding", "Cut ungrounded generation by 34% with a corrective RAG workflow"),
  fact("tools", "RAG, Python, Docker", { weight: 0.55 }),
  fact("incidents", "Resolved 50 production incidents in two months"),
];

describe("buildIndex", () => {
  const search = buildIndex(FACTS);

  it("finds the line that proves it", () => {
    expect(search("Can you reduce latency?").hits[0]?.fact.id).toBe("latency");
  });

  it("understands a word the portfolio phrases differently", () => {
    const [hit] = search("How do you stop hallucinations?").hits;
    expect(hit?.fact.id).toBe("grounding");
    expect(hit?.matched).toContain("ungrounded");
  });

  it("puts having done it above having listed it", () => {
    expect(search("RAG").hits.map((hit) => hit.fact.id)).toEqual(["grounding", "tools"]);
  });

  it("treats a short plural as the same word", () => {
    const apis = buildIndex([fact("apis", "Designed REST APIs"), fact("aws", "Ran it on AWS")]);
    expect(apis("Have you built an API?").hits[0]?.fact.id).toBe("apis");
    expect(apis("AWS").hits[0]?.fact.id).toBe("aws");
  });

  it.each([
    ["node", "nodes"],
    ["code", "codes"],
    ["page", "pages"],
    ["cache", "caches"],
    ["query", "queries"],
    ["test", "testing"],
  ])("matches %s and %s both ways", (one, other) => {
    expect(buildIndex([fact("a", `a single ${one}`)])(other).hits).toHaveLength(1);
    expect(buildIndex([fact("a", `several ${other}`)])(one).hits).toHaveLength(1);
  });

  it("refuses rather than stretching a weak match", () => {
    const answer = search("Can you fly a helicopter over production volcanoes?");
    expect(answer.hits).toEqual([]);
    expect(answer.missing).toContain("helicopter");
  });

  it("names the words it could not back up", () => {
    const answer = search("latency on Kubernetes");
    expect(answer.hits).toHaveLength(1);
    expect(answer.missing).toEqual(["kubernetes"]);
  });

  it("has nothing to say about an empty question or an empty portfolio", () => {
    expect(search("???").hits).toEqual([]);
    expect(buildIndex([])("latency").hits).toEqual([]);
  });
});

describe("the portfolio as facts", () => {
  it("quotes the résumé word for word and links to where it says so", () => {
    const facts = factsOf(makePortfolio());
    expect(facts).toContainEqual(
      expect.objectContaining({ text: "Cut latency by 70%", to: "/#experience" }),
    );
    expect(facts).toContainEqual(expect.objectContaining({ to: "/projects/alpha-project" }));
  });

  it("covers what the page shows beyond work, such as languages and interests", () => {
    const search = buildIndex(
      factsOf(makePortfolio({ section_order: ["languages", "interests"] })),
    );
    expect(search("Do you speak German?").hits[0]?.fact.to).toBe("/#languages");
    expect(search("cycling").hits[0]?.fact.to).toBe("/#interests");
  });

  it("reads every kind of entry in full, down to the venue and the coursework", () => {
    const base = makePortfolio();
    const data = makePortfolio({
      section_order: ["education", "talks", "awards", "publications", "volunteering", "blog"],
      talks: [
        {
          id: 1,
          title: "Boring ledgers",
          event: "PyCon",
          date: null,
          url: "",
          slides_url: "",
          order: 0,
        },
      ],
      awards: [
        {
          id: 1,
          title: "Best paper",
          issuer: "Godavari",
          date: null,
          description: "For replicas",
          order: 0,
        },
      ],
      publications: [
        {
          id: 1,
          title: "On quorums",
          authors: "T",
          venue: "SoCC",
          date: null,
          doi: "",
          url: "",
          abstract: "Placement",
          order: 0,
        },
      ],
      posts: [
        {
          id: 1,
          title: "Migrating",
          slug: "m",
          summary: "Leaving Kafka behind.",
          published_on: "2026-01-01",
          reading_minutes: 1,
        },
      ],
      education: base.education.map((entry) => ({ ...entry, coursework: ["Compilers"] })),
    });
    const search = buildIndex(factsOf(data));
    for (const word of [
      "PyCon",
      "Godavari",
      "replicas",
      "SoCC",
      "placement",
      "Kafka",
      "compilers",
      "thesis",
    ]) {
      expect(search(word), word).toMatchObject({ missing: [] });
      expect(search(word).hits, word).not.toEqual([]);
    }
  });

  it("never quotes what the owner has hidden", () => {
    const hidden = factsOf(makePortfolio({ settings: { show_hobbies: false } }));
    expect(hidden.some((entry) => entry.text === "Cycling")).toBe(false);
    const onlyAbout = factsOf(makePortfolio({ section_order: ["about"] }));
    expect(onlyAbout.some((entry) => entry.to.startsWith("/#experience"))).toBe(false);
  });

  it("quotes personal details only when the owner shows them", () => {
    const profile = { work_authorisation: "Open to relocation" };
    const ask = (show_personal_details: boolean) =>
      buildIndex(factsOf(makePortfolio({ profile, settings: { show_personal_details } })))("visa");
    expect(ask(true).hits[0]?.fact.text).toBe("Open to relocation");
    expect(ask(false).hits).toEqual([]);
  });

  it("only suggests skills that the work backs up", () => {
    // The fixture lists Python and Go, and no highlight mentions either.
    expect(suggestionsFrom(makePortfolio())).toEqual([]);
  });
});
