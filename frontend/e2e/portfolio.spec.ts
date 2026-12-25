import { expect, test } from "@playwright/test";

/**
 * End-to-end against a production build and the real API.
 *
 * These assume the backend is running on :8000 with `seed_demo` data — the
 * Makefile's `make e2e` target does both.
 */

test.describe("homepage", () => {
  test("renders every section the API returns", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const sections = page.locator("main section[id]");
    await expect(sections.first()).toBeVisible();
    expect(await sections.count()).toBeGreaterThan(5);

    for (const id of ["experience", "projects", "skills", "education"]) {
      await expect(page.locator(`section#${id}`)).toHaveCount(1);
    }
  });

  test("never scrolls sideways", async ({ page }) => {
    await page.goto("/");
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflows, "the page body must not scroll horizontally").toBe(false);
  });

  test("has no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("exposes Person structured data for search engines", async ({ page }) => {
    await page.goto("/");
    const jsonLd = await page.locator("#structured-data").textContent();
    expect(jsonLd).toBeTruthy();
    expect(JSON.parse(jsonLd ?? "{}")["@type"]).toBe("Person");
  });
});

test.describe("navigation", () => {
  test("opens a project case study", async ({ page }) => {
    await page.goto("/");
    await page.locator("section#projects a").first().click();
    await expect(page).toHaveURL(/\/projects\/[\w-]+/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("a deep link to a project works on a cold load", async ({ page }) => {
    await page.goto("/");
    const href = await page.locator("section#projects a").first().getAttribute("href");
    expect(href).toBeTruthy();

    await page.goto(href ?? "/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /all projects/i })).toBeVisible();
  });

  test("every section link in the menu works from a project page", async ({ page }, info) => {
    await page.goto("/");
    await expect(page.locator("main section[id]").first()).toBeVisible();
    const sections = await page
      .locator("main section[id]")
      .evaluateAll((all) => all.map((section) => section.id));
    expect(sections.length).toBeGreaterThan(5);
    for (const id of sections) {
      await page.goto("/projects/ledgerline");
      if (info.project.name === "mobile") {
        await page.getByRole("button", { name: "Sections" }).click();
      }
      const link = page.locator(`header nav a[href="/#${id}"]:visible`);
      // The wide menu shows the first six; the rest are reached by scrolling.
      if ((await link.count()) === 0) continue;
      await link.click();
      await expect(page).toHaveURL(new RegExp(`/#${id}$`));
      await expect(page.locator(`section#${id}`)).toBeInViewport();
    }
  });

  test("a project leads back to the projects on the main page", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("link", { name: /case study/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/projects\/.+/);
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();

    await page
      .getByRole("link", { name: /projects/i })
      .filter({ hasText: "←" })
      .click();
    await expect(page.locator("section#projects")).toBeInViewport();
    await expect(page.locator("section#skills")).toHaveCount(1);
  });

  test("Back returns to the spot that was left", async ({ page }) => {
    await page.goto("/");
    const card = page.getByRole("link", { name: /case study/i }).last();
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await expect(page).toHaveURL(/\/projects\/.+/);
    await page.goBack();
    await expect(card).toBeInViewport();
  });

  test("choosing the same section twice scrolls to it twice", async ({ page }, info) => {
    test.skip(info.project.name === "mobile", "the same links, in a menu that closes");
    await page.goto("/");
    const link = page.locator('header nav a[href="/#experience"]');
    await link.click();
    await expect(page.locator("#experience-heading")).toBeInViewport();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.locator("#experience-heading")).not.toBeInViewport();
    await link.click();
    await expect(page.locator("#experience-heading")).toBeInViewport();
  });

  test("a project that fails to load offers a retry that works", async ({ page }) => {
    await page.route("**/api/v1/projects/**", (route) =>
      route.fulfill({ status: 503, body: "{}" }),
    );
    await page.goto("/projects/ledgerline");
    const retry = page.getByRole("button", { name: /try again/i });
    await expect(retry).toBeVisible({ timeout: 15_000 });
    await page.unroute("**/api/v1/projects/**");
    await retry.click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ledgerline");
  });

  test("shows a 404 page for an unknown route", async ({ page }) => {
    await page.goto("/definitely-not-a-page");
    await expect(page.getByText("404")).toBeVisible();
  });

  test("the resume page renders and offers printing", async ({ page }) => {
    await page.goto("/resume");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /print/i })).toBeVisible();
  });
});

test.describe("preferences", () => {
  test("theme choice applies and survives a reload", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("radio", { name: /light/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });
});

test.describe("contact form", () => {
  test("accepts a message and confirms it arrived", async ({ page }) => {
    await page.goto("/");
    await page.locator("section#contact").scrollIntoViewIfNeeded();

    const unique = `Playwright run ${Date.now()}`;
    await page.getByLabel(/your name/i).fill("E2E Recruiter");
    await page.getByLabel(/your email/i).fill("e2e@example.com");
    await page.getByLabel(/subject/i).fill(unique);
    await page.getByLabel(/message/i).fill("This message came from the end-to-end suite.");
    await page.getByRole("button", { name: /send message/i }).click();

    await expect(page.getByText(/your message has arrived/i)).toBeVisible({ timeout: 15_000 });
  });

  test("a double click sends one message", async ({ page }) => {
    let sent = 0;
    await page.route("**/api/v1/contact/", async (route) => {
      if (route.request().method() === "POST") sent += 1;
      await new Promise((done) => setTimeout(done, 300));
      await route.fulfill({ status: 201, json: { detail: "Message received." } });
    });
    await page.goto("/");
    await page.getByLabel(/your name/i).fill("Recruiter");
    await page.getByLabel(/your email/i).fill("recruiter@example.com");
    await page.getByLabel(/message/i).fill("We have a role that may suit you.");
    await page.getByRole("button", { name: /send message/i }).dblclick();
    await expect(page.getByText(/your message has arrived/i)).toBeVisible();
    expect(sent).toBe(1);
  });

  test("rejects an invalid email", async ({ page }) => {
    await page.goto("/");
    await page.locator("section#contact").scrollIntoViewIfNeeded();

    await page.getByLabel(/your name/i).fill("E2E");
    await page.getByLabel(/your email/i).fill("nope");
    await page.getByLabel(/message/i).fill("Long enough message body here.");
    await page.getByRole("button", { name: /send message/i }).click();

    await expect(page.getByText(/your message has arrived/i)).toHaveCount(0);
  });
});

test.describe("command palette", () => {
  test("opens with the keyboard and navigates to a project", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "the ⌘K shortcut is a desktop affordance");

    await page.goto("/");
    // The header (and with it the palette's key listener) mounts only once the
    // portfolio payload has arrived — wait for it before sending the shortcut.
    await expect(page.getByRole("button", { name: /search/i })).toBeVisible();

    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("dialog")).toBeVisible();

    await page.getByRole("combobox").fill("Ledger");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/projects\//);

    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("asking the portfolio", () => {
  test("quotes evidence with its source, and refuses without any", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("searchbox");
    await box.fill("Can you cut latency?");
    await box.press("Enter");
    const evidence = page.locator("#answer li");
    await expect(evidence.first()).toContainText(/latency/i);
    await expect(evidence.first().getByRole("link")).toHaveAttribute("href", /^\/(#|projects)/);

    await box.fill("Can you fly a helicopter?");
    await box.press("Enter");
    await expect(page.getByText(/nothing on this page backs that up/i)).toBeVisible();
    await expect(evidence).toHaveCount(0);

    // One endless word must not push the page wider than the screen.
    await box.fill("a".repeat(300));
    await box.press("Enter");
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflows).toBe(false);
  });
});

test.describe("blog", () => {
  test("opens a post from the list", async ({ page }) => {
    await page.goto("/blog");
    await page.getByRole("link", { name: /the migration nobody noticed/i }).click();
    await expect(page).toHaveURL(/\/blog\//);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/migration nobody noticed/i);
  });
});
