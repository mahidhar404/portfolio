import { describe, expect, it } from "vitest";

import { buildSculpture, kolamLine } from "../sculpture";
import { buildForm, FORMS } from "../shapes";

describe("the point forms", () => {
  it.each(FORMS)("%s fills every point, inside the view", (form) => {
    const points = buildForm(form, 2000);
    expect(points).toHaveLength(6000);
    expect(points.every((value) => Number.isFinite(value) && Math.abs(value) < 4)).toBe(true);
  });

  it("is the same on every visit", () => {
    expect(buildForm("helix", 50)).toEqual(buildForm("helix", 50));
  });
});

describe("the sculpture", () => {
  it("is one unbroken line", () => {
    const start = kolamLine(0).at;
    kolamLine(1).at.forEach((value, axis) => expect(value).toBeCloseTo(start[axis] ?? NaN));
  });

  it("only indexes vertices that exist, within 16 bits", () => {
    const { vertices, indices } = buildSculpture();
    const count = vertices.length / 8;
    expect(Number.isInteger(count)).toBe(true);
    expect(count).toBeLessThan(65_536);
    expect(indices.reduce((most, index) => Math.max(most, index), 0)).toBe(count - 1);
    expect(vertices.every(Number.isFinite)).toBe(true);
  });
});
