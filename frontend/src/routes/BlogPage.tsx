import { useTranslation } from "react-i18next";

import { usePortfolio } from "@/api/hooks";
import { PostList } from "@/components/PostList";
import { SectionSkeleton } from "@/components/ui/Skeleton";
import { useDocumentHead } from "@/lib/useDocumentHead";

import { LoadFailure } from "./LoadFailure";

export function BlogPage() {
  const { t } = useTranslation();
  const { data, isPending, isError, error, refetch } = usePortfolio();

  useDocumentHead({
    title: data ? `${t("sections.blog")} — ${data.profile.full_name}` : t("common.loading"),
    description: t("eyebrow.blog"),
  });

  if (isPending) return <SectionSkeleton />;
  if (isError) return <LoadFailure error={error} onRetry={() => void refetch()} />;

  return (
    <div className="mx-auto max-w-4xl px-5 py-16 md:py-24">
      <h1 className="font-display text-6xl leading-none font-extrabold md:text-7xl">
        {t("sections.blog")}
      </h1>
      <p className="mt-3 mb-10 text-xl text-muted">{t("eyebrow.blog")}</p>
      <PostList posts={data.posts} />
    </div>
  );
}
