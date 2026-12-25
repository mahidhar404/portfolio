import { afterEach, describe, expect, it, vi } from "vitest";

import { readPreference } from "@/lib/storage";
import { readStoredTheme } from "@/lib/theme";

describe("when the browser blocks storage", () => {
  afterEach(() => vi.restoreAllMocks());

  it("falls back to defaults instead of throwing", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(readPreference("anything")).toBeNull();
    expect(readStoredTheme()).toBe("dark");
  });
});
