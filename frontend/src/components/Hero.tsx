import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import type { Portfolio } from "@/api/types";
import { AskPortfolio } from "@/ask/AskPortfolio";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Image } from "@/components/ui/Image";
import { initials, mediaUrl } from "@/lib/format";
import { readPreference, writePreference } from "@/lib/storage";

// Decoration must never delay the words, so it arrives in its own chunk.
const Field = lazy(() => import("@/field/Field"));

const MOTION_KEY = "portfolio-motion";

/** What the visitor chose here, or else what their system asks for. */
function prefersStill(): boolean {
  const chosen = readPreference(MOTION_KEY);
  if (chosen) return chosen === "pause";
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function Hero({ data }: { data: Portfolio }) {
  const { t } = useTranslation();
  const [answering, setAnswering] = useState(false);
  const [still, setStill] = useState(prefersStill);
  useEffect(() => {
    const system = window.matchMedia("(prefers-reduced-motion: reduce)");
    const follow = () => setStill(prefersStill());
    system.addEventListener("change", follow);
    return () => system.removeEventListener("change", follow);
  }, []);
  const { profile, settings, social_links: socialLinks } = data;

  return (
    <section aria-label={profile.full_name}>
      <ErrorBoundary fallback={() => null}>
        <Suspense fallback={null}>
          <Field answering={answering} still={still} />
        </Suspense>
      </ErrorBoundary>

      <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col justify-center gap-9 px-5 pt-[38svh] pb-16 lg:pt-14">
        <div className="max-w-3xl lg:max-w-xl">
          {settings.show_photo && profile.photo ? (
            <Image
              src={profile.photo}
              alt={profile.full_name}
              width={96}
              height={96}
              eager
              fallback={initials(profile.full_name)}
              className="mb-6 w-20 rounded-full"
            />
          ) : null}
          <h1 className="font-display text-[clamp(3.25rem,9vw,7rem)] leading-[0.88] font-extrabold tracking-[-0.035em] text-balance">
            {profile.full_name}
          </h1>
          {profile.headline ? (
            <p className="mt-6 font-display text-2xl leading-tight font-semibold text-balance text-brand md:text-3xl">
              {profile.headline}
            </p>
          ) : null}
          {profile.tagline ? (
            <p className="mt-3 max-w-[46ch] text-xl leading-snug text-muted">{profile.tagline}</p>
          ) : null}
        </div>

        <AskPortfolio data={data} onAnswer={setAnswering} />

        <div className="flex max-w-2xl flex-wrap items-center gap-x-6 gap-y-3">
          {profile.resume_pdf_en ? (
            <a
              href={mediaUrl(profile.resume_pdf_en)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn"
            >
              {t("common.downloadResume")}
            </a>
          ) : null}
          {socialLinks.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noreferrer noopener"
              className="py-2 font-medium underline decoration-rule decoration-2 underline-offset-4 hover:decoration-brand"
            >
              {link.platform}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              writePreference(MOTION_KEY, still ? "play" : "pause");
              setStill(!still);
            }}
            className="no-print cursor-pointer py-2 text-muted hover:text-ink"
          >
            {t(still ? "motion.play" : "motion.pause")}
          </button>
          {profile.availability ? <p className="w-full text-good">{profile.availability}</p> : null}
        </div>
      </div>
    </section>
  );
}
