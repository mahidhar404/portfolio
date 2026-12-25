import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";

import { ApiError } from "@/api/client";
import { usePost } from "@/api/hooks";
import { Markdown } from "@/components/ui/Markdown";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatFullDate } from "@/lib/format";
import { useDocumentHead } from "@/lib/useDocumentHead";

import { LoadFailure } from "./LoadFailure";

export function BlogPostPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { t, i18n } = useTranslation();
  const { data: post, isPending, error, refetch } = usePost(slug);

  useDocumentHead({
    title: post
      ? `${post.title} — ${t("sections.blog")}`
      : t(isPending ? "common.loading" : "sections.blog"),
    description: post?.summary,
    jsonLd: post
      ? {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.summary,
          datePublished: post.published_on,
        }
      : undefined,
  });

  if (isPending) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-5 py-16">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const back = (
    <Link to="/blog" className="inline-block py-1 text-muted hover:text-ink">
      ← {t("blog.all")}
    </Link>
  );

  // A sleeping backend is not a missing post: only a 404 says that.
  if (!post && error && !(error instanceof ApiError && error.status === 404)) {
    return <LoadFailure error={error} onRetry={() => void refetch()} />;
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24">
        <h1 className="mb-4 font-display text-4xl font-bold">{t("blog.notFound")}</h1>
        {back}
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-5 py-16">
      {back}
      <h1 className="mt-6 font-display text-5xl leading-[0.95] font-extrabold text-balance md:text-6xl">
        {post.title}
      </h1>
      <p className="mt-4 text-xl text-muted">{post.summary}</p>
      <p className="tabular mt-4 border-b border-rule pb-6 text-base text-faint">
        {formatFullDate(post.published_on, i18n.language)}
        {" · "}
        {t("blog.minutes", { count: post.reading_minutes })}
      </p>
      <Markdown className="mt-8 text-xl text-ink">{post.body}</Markdown>
    </article>
  );
}
