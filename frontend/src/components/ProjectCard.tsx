import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { ProjectList } from "@/api/types";
import { Image } from "@/components/ui/Image";
import { Signature } from "@/components/ui/Signature";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/cn";
import type { Hue } from "@/sections/hues";

interface ProjectCardProps {
  project: ProjectList;
  hue: Hue;
  eager?: boolean;
  /** Span the row, picture beside the words. An odd count opens with one of these. */
  wide?: boolean;
}

export function ProjectCard({ project, hue, eager = false, wide = false }: ProjectCardProps) {
  const { t } = useTranslation();
  const metrics = Object.entries(project.metrics ?? {}).slice(0, 3);

  return (
    <article
      data-hue={hue}
      className={cn(
        "group flex flex-col overflow-hidden rounded-panel border border-rule bg-surface/92 backdrop-blur-sm transition-colors hover:border-hue",
        wide && "sm:col-span-2 lg:grid lg:grid-cols-[1fr_1.15fr]",
      )}
    >
      {/* The cover is a convenience target for pointer users. The heading below
          links to the same place, so this one is hidden from assistive tech and
          removed from the tab order rather than duplicating the link. */}
      <Link to={`/projects/${project.slug}`} aria-hidden="true" tabIndex={-1} className="block">
        {project.cover_image ? (
          <Image
            src={project.cover_image}
            alt=""
            width={1200}
            height={675}
            eager={eager}
            fallback={project.title}
            className="w-full"
          />
        ) : (
          <div
            className={cn(
              "flex aspect-video items-center justify-center overflow-hidden bg-hue-soft",
              wide && "lg:aspect-auto lg:h-full",
            )}
          >
            <Signature
              name={project.title}
              className="w-3/4 transition-transform duration-700 ease-out group-hover:rotate-[24deg]"
            />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <h3 className="font-display text-2xl leading-tight font-bold">
          <Link to={`/projects/${project.slug}`} className="underline-offset-4 hover:underline">
            {project.title}
          </Link>
        </h3>

        <p className="leading-snug text-muted">{project.summary}</p>

        {metrics.length > 0 ? (
          <dl className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
            {metrics.map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-base text-muted">{label}</dt>
                <dd className="tabular font-display text-2xl leading-tight font-bold text-hue-deep">
                  {String(value)}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {project.skills.length > 0 ? (
          <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
            {project.skills.slice(0, 5).map((skill) => (
              <Tag key={skill.id}>{skill.name}</Tag>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-5 pt-1">
          <Link
            to={`/projects/${project.slug}`}
            className="font-semibold text-brand hover:underline"
          >
            {t("common.viewCaseStudy")} →
          </Link>
          {project.repo_url ? (
            <a
              href={project.repo_url}
              target="_blank"
              rel="noreferrer noopener"
              className="text-muted hover:text-ink hover:underline"
            >
              {t("common.sourceCode")}
            </a>
          ) : null}
          {project.live_url ? (
            <a
              href={project.live_url}
              target="_blank"
              rel="noreferrer noopener"
              className="text-muted hover:text-ink hover:underline"
            >
              {t("common.liveSite")}
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
