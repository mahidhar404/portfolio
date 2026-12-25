import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { PostList } from "@/components/PostList";
import { Section } from "@/components/ui/Section";

import type { SectionProps } from "./types";

const LATEST = 3;

export function BlogSection({ data, id, title, eyebrow }: SectionProps) {
  const { t } = useTranslation();
  return (
    <Section id={id} title={title} eyebrow={eyebrow}>
      <PostList posts={data.posts.slice(0, LATEST)} />
      {data.posts.length > LATEST ? (
        <Link to="/blog" className="btn mt-6">
          {t("blog.all")}
        </Link>
      ) : null}
    </Section>
  );
}
