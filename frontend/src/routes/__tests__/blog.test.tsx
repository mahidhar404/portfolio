import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { BlogPage } from "@/routes/BlogPage";
import { BlogPostPage } from "@/routes/BlogPostPage";
import { makePortfolio } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";
import { server } from "@/test/server";

const post = {
  id: 1,
  title: "A first post",
  slug: "a-first-post",
  summary: "What it is about.",
  published_on: "2026-01-02",
  reading_minutes: 3,
};

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/blog" element={<BlogPage />} />
      <Route path="/blog/:slug" element={<BlogPostPage />} />
    </Routes>,
    { route },
  );
}

describe("the blog", () => {
  it("holds a place until the first post is written", async () => {
    renderAt("/blog");
    expect(await screen.findByText(/first post is on its way/i)).toBeInTheDocument();
  });

  it("lists the posts", async () => {
    server.use(
      http.get("*/api/v1/portfolio/", () => HttpResponse.json(makePortfolio({ posts: [post] }))),
    );
    renderAt("/blog");
    expect(await screen.findByRole("link", { name: /a first post/i })).toHaveAttribute(
      "href",
      "/blog/a-first-post",
    );
    expect(screen.queryByText(/on its way/i)).not.toBeInTheDocument();
  });

  it("shows one post in full", async () => {
    server.use(
      http.get("*/api/v1/posts/a-first-post/", () =>
        HttpResponse.json({ ...post, body: "## A heading\n\nThe words." }),
      ),
    );
    renderAt("/blog/a-first-post");
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("A first post");
    expect(await screen.findByText("The words.")).toBeInTheDocument();
  });

  it("offers a retry, not a denial, when the backend is down", async () => {
    server.use(http.get("*/api/v1/posts/:slug/", () => new HttpResponse(null, { status: 503 })));
    renderAt("/blog/a-first-post");
    expect(
      await screen.findByRole("button", { name: /try again/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/doesn't exist/i)).not.toBeInTheDocument();
  });

  it("says so when a post does not exist", async () => {
    server.use(http.get("*/api/v1/posts/:slug/", () => new HttpResponse(null, { status: 404 })));
    renderAt("/blog/nope");
    expect(
      await screen.findByText(/that post doesn't exist/i, {}, { timeout: 5000 }),
    ).toBeVisible();
  });
});
