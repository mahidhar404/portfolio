import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { Portfolio } from "@/api/types";

import { buildIndex, factsOf, suggestionsFrom, type Hit } from "./search";

interface AskPortfolioProps {
  data: Portfolio;
  /** Called with whether the last question found evidence. */
  onAnswer: (found: boolean) => void;
}

/** Ask a question, get lines from the portfolio back. Nothing is generated. */
export function AskPortfolio({ data, onAnswer }: AskPortfolioProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const [question, setQuestion] = useState("");
  const facts = useMemo(() => factsOf(data), [data]);
  const search = useMemo(() => buildIndex(facts), [facts]);
  const suggestions = useMemo(() => suggestionsFrom(data), [data]);
  const answer = useMemo(() => (question ? search(question) : null), [question, search]);

  function ask(text: string): void {
    const asked = text.trim();
    setDraft(text);
    setQuestion(asked);
    onAnswer(asked !== "" && search(asked).hits.length > 0);
  }

  if (facts.length === 0) return null;

  return (
    <div className="max-w-2xl">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          ask(draft);
        }}
        className="flex gap-2 rounded-2xl border border-rule bg-surface/90 p-2 shadow-[var(--shadow-lift)] backdrop-blur-md focus-within:border-brand"
      >
        <label htmlFor="ask" className="sr-only">
          {t("ask.label")}
        </label>
        <input
          id="ask"
          type="search"
          value={draft}
          maxLength={300}
          autoComplete="off"
          placeholder={t("ask.placeholder")}
          onChange={(event) => {
            setDraft(event.target.value);
            if (event.target.value === "") ask("");
          }}
          className="min-w-0 flex-1 bg-transparent px-3 text-ink outline-none placeholder:text-faint"
        />
        <button type="submit" className="btn btn-sun">
          {t("ask.submit")}
        </button>
      </form>

      {suggestions.length > 0 ? (
        <ul aria-label={t("ask.suggestions")} className="mt-3 flex flex-wrap gap-2">
          {suggestions.map((name) => (
            <li key={name}>
              <button
                type="button"
                aria-pressed={question === name}
                onClick={() => ask(name)}
                className="cursor-pointer rounded-full border border-rule bg-surface/80 px-3.5 py-1 text-base text-muted transition-colors hover:border-brand hover:text-ink aria-pressed:border-brand aria-pressed:text-ink"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div id="answer" aria-live="polite">
        {answer ? (
          <div className="mt-4 rounded-2xl border border-rule bg-surface/92 px-5 backdrop-blur-md">
            {answer.hits.length > 0 ? (
              <ol className="divide-y divide-rule">
                {answer.hits.map((hit, index) => (
                  <Evidence
                    key={`${question}-${hit.fact.id}`}
                    hit={hit}
                    best={answer.hits[0]?.score ?? hit.score}
                    delay={index * 90}
                  />
                ))}
              </ol>
            ) : (
              <p className="py-4">{t("ask.nothing")}</p>
            )}
            <p className="border-t border-rule py-3 text-[0.95rem] wrap-anywhere text-faint">
              {answer.missing.length > 0
                ? `${t("ask.missing", { words: answer.missing.slice(0, 5).join(", ") })} `
                : ""}
              {t("ask.how", { count: facts.length })}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Evidence({ hit, best, delay }: { hit: Hit; best: number; delay: number }) {
  return (
    <li className="arrive py-4" style={{ animationDelay: `${delay}ms` }}>
      <p className="leading-snug">
        <Marked text={hit.fact.text} words={hit.matched} />
      </p>
      <div className="mt-2 flex items-center gap-3 text-[0.95rem]">
        <span aria-hidden="true" className="h-1 w-16 shrink-0 rounded-full bg-raised">
          <span
            className="block h-full rounded-full bg-sun"
            style={{ width: `${Math.round((hit.score / best) * 100)}%` }}
          />
        </span>
        <Link to={hit.fact.to} className="text-brand underline-offset-4 hover:underline">
          {hit.fact.source}
        </Link>
      </div>
    </li>
  );
}

function Marked({ text, words }: { text: string; words: readonly string[] }) {
  const wanted = new Set(words);
  return text.split(/([a-z0-9][a-z0-9+#]*)/i).map((part, index) =>
    wanted.has(part.toLowerCase()) ? (
      <mark key={index} className="bg-transparent font-bold text-brand">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
