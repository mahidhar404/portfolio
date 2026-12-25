import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { PostList as Post } from "@/api/types";
import { formatFullDate } from "@/lib/format";

/** Posts, newest first, or a note that the first one is still being written. */
export function PostList({ posts }: { posts: readonly Post[] }) {
  const { t, i18n } = useTranslation();

  if (posts.length === 0) {
    return (
      <div className="rounded-panel border border-dashed border-faint bg-surface/90 px-6 py-12 sm:px-10">
        <p className="font-display text-2xl font-bold">{t("blog.emptyTitle")}</p>
        <p className="mt-2 max-w-[52ch] text-muted">{t("blog.emptyBody")}</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-rule rounded-panel border border-rule bg-surface/90 px-5 sm:px-6">
      {posts.map((post) => (
        <li key={post.id} className="py-6">
          <h3 className="font-display text-2xl leading-tight font-bold">
            <Link to={`/blog/${post.slug}`} className="underline-offset-4 hover:underline">
              {post.title}
            </Link>
          </h3>
          <p className="mt-1.5 max-w-[60ch] text-muted">{post.summary}</p>
          <p className="tabular mt-2 text-base text-faint">
            {formatFullDate(post.published_on, i18n.language)}
            {" · "}
            {t("blog.minutes", { count: post.reading_minutes })}
          </p>
        </li>
      ))}
    </ul>
  );
}
