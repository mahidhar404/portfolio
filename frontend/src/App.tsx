import { lazy, Suspense } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { usePortfolio } from "@/api/hooks";
import { Header } from "@/components/Header";
import { SectionSkeleton } from "@/components/ui/Skeleton";
import { useBrandColors } from "@/lib/useBrandColors";
import { useScrollOnNavigate } from "@/lib/useScrollOnNavigate";
import { HomePage } from "@/routes/HomePage";

// Route-level code splitting: the homepage ships in the initial bundle, the
// rest arrives only if the visitor navigates there.
const ProjectsPage = lazy(() =>
  import("@/routes/ProjectsPage").then((m) => ({ default: m.ProjectsPage })),
);
const ProjectDetailPage = lazy(() =>
  import("@/routes/ProjectDetailPage").then((m) => ({ default: m.ProjectDetailPage })),
);
const BlogPage = lazy(() => import("@/routes/BlogPage").then((m) => ({ default: m.BlogPage })));
const BlogPostPage = lazy(() =>
  import("@/routes/BlogPostPage").then((m) => ({ default: m.BlogPostPage })),
);
const ResumePage = lazy(() =>
  import("@/routes/ResumePage").then((m) => ({ default: m.ResumePage })),
);
const NotFoundPage = lazy(() =>
  import("@/routes/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);

export function App() {
  const { t } = useTranslation();
  const { data } = usePortfolio();
  useScrollOnNavigate(data !== undefined);
  useBrandColors(data?.settings.primary_color, data?.settings.accent_color);

  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-md bg-brand px-4 py-2 text-on-brand focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
      >
        {t("common.skip")}
      </a>

      {data ? <Header data={data} /> : null}

      <main id="main">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-5">
              <SectionSkeleton />
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:slug" element={<ProjectDetailPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/resume" element={<ResumePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      {data ? (
        <footer className="no-print border-t border-rule bg-canvas py-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 text-[0.95rem] text-muted">
            <p>
              © {new Date().getFullYear()} {data.profile.full_name}
            </p>
            <nav aria-label={t("nav.footer")} className="flex flex-wrap gap-x-5 gap-y-1">
              <Link to="/resume" className="py-1 hover:text-ink hover:underline">
                {t("nav.resume")}
              </Link>
              {data.social_links.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="py-1 hover:text-ink hover:underline"
                >
                  {link.platform}
                </a>
              ))}
            </nav>
          </div>
        </footer>
      ) : null}
    </>
  );
}
