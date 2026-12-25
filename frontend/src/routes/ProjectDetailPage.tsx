import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { ApiError } from "@/api/client";
import { useProject } from "@/api/hooks";
import type { ProjectDetail } from "@/api/types";
import { Image } from "@/components/ui/Image";
import { Markdown } from "@/components/ui/Markdown";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tag } from "@/components/ui/Tag";
import { formatRange, mediaUrl } from "@/lib/format";
import { useDocumentHead } from "@/lib/useDocumentHead";

import { LoadFailure } from "./LoadFailure";

export function ProjectDetailPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { t, i18n } = useTranslation();
  const { data: project, isPending, error, refetch } = useProject(slug);

  useDocumentHead({
    title: project ? `${project.title} — ${t("sections.projects")}` : t("common.loading"),
    description: project?.summary,
    image: mediaUrl(project?.cover_image),
    jsonLd: project
      ? {
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: project.title,
          description: project.summary,
          url: project.live_url || undefined,
          codeRepository: project.repo_url || undefined,
        }
      : undefined,
  });

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-5 py-14">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-11 w-3/4" />
        <Skeleton className="aspect-video w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  // A sleeping backend is not a missing project: only a 404 says that.
  if (!project && error && !(error instanceof ApiError && error.status === 404)) {
    return <LoadFailure error={error} onRetry={() => void refetch()} />;
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-lg px-5 py-32 text-center">
        <h1 className="font-display text-2xl font-semibold">{t("error.projectMissing")}</h1>
        <Link to="/#projects" className="mt-4 inline-block text-brand hover:underline">
          ← {t("common.backToProjects")}
        </Link>
      </div>
    );
  }

  const metrics = Object.entries(project.metrics ?? {});

  return (
    <article data-hue="rani" className="mx-auto max-w-3xl px-5 py-14">
      <Link
        to="/#projects"
        className="mb-6 inline-block py-1 font-display font-medium text-muted hover:text-ink"
      >
        ← {t("common.backToProjects")}
      </Link>

      <header className="space-y-4">
        <h1 className="font-display text-5xl leading-[0.95] font-extrabold text-balance md:text-7xl">
          {project.title}
        </h1>
        <p className="text-xl text-muted">{project.summary}</p>

        <div className="tabular flex flex-wrap gap-x-5 gap-y-1 text-muted">
          {project.role ? <span>{project.role}</span> : null}
          <span>
            {formatRange(project.start_date, project.end_date, t("common.present"), i18n.language)}
          </span>
        </div>

        <div className="flex flex-wrap gap-3 pb-1">
          {project.live_url ? (
            <a
              href={project.live_url}
              target="_blank"
              rel="noreferrer noopener"
              className="btn btn-sun"
            >
              {t("common.liveSite")} →
            </a>
          ) : null}
          {project.repo_url ? (
            <a href={project.repo_url} target="_blank" rel="noreferrer noopener" className="btn">
              {t("common.sourceCode")} →
            </a>
          ) : null}
        </div>
      </header>

      {project.cover_image ? (
        <Image
          src={project.cover_image}
          alt={project.title}
          width={1200}
          height={675}
          eager
          className="mt-8 w-full rounded-panel"
        />
      ) : null}

      {metrics.length > 0 ? (
        <dl className="mt-8 grid grid-cols-2 gap-4 border-y border-rule py-6 sm:grid-cols-3">
          {metrics.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-muted">{label}</dt>
              <dd className="tabular font-display text-4xl font-semibold text-hue-deep">
                {String(value)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {project.skills.length > 0 ? (
        <div className="mt-6 flex flex-wrap gap-1.5">
          {project.skills.map((skill) => (
            <Tag key={skill.id}>{skill.name}</Tag>
          ))}
        </div>
      ) : null}

      {project.description ? (
        <Markdown className="mt-8 text-lg">{project.description}</Markdown>
      ) : null}

      <Judgement project={project} />

      {project.case_study ? (
        <Markdown className="mt-8 text-lg">{project.case_study}</Markdown>
      ) : null}

      {project.images.length > 0 ? (
        <div className="mt-10 space-y-6">
          {project.images.map((shot) => (
            <figure key={shot.id}>
              <Image
                src={shot.image}
                alt={shot.caption ?? ""}
                width={1200}
                height={750}
                className="w-full rounded-panel"
              />
              {shot.caption ? (
                <figcaption className="mt-2 text-center text-muted">{shot.caption}</figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}
    </article>
  );
}

const JUDGEMENT = [
  { field: "problem", hue: "peacock" },
  { field: "decision", hue: "rani" },
  { field: "evidence", hue: "leaf" },
  { field: "lesson", hue: "kumkum" },
] as const;

/** The reasoning behind a project. Parts nobody has written yet stay out. */
function Judgement({ project }: { project: ProjectDetail }) {
  const { t } = useTranslation();
  const written = JUDGEMENT.filter(({ field }) => project[field]);
  if (written.length === 0) return null;

  return (
    <section aria-labelledby="judgement-heading" className="mt-12">
      <h2 id="judgement-heading" className="font-display text-3xl font-semibold">
        {t("judgement.title")}
      </h2>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        {written.map(({ field, hue }) => (
          <div key={field} data-hue={hue} className="rounded-panel bg-hue-soft p-5 sm:p-6">
            <dt className="font-display text-xl font-medium text-hue-deep">
              {t(`judgement.${field}`)}
            </dt>
            <dd className="mt-1.5">{project[field]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
