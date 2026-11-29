import { describe, expect, it } from "vitest";
import { RETAKE_WEEKS, upcomingRetakeWeek } from "../src";

describe("retake weeks (planning national 2026-2027, row SUP)", () => {
  it("lists one Monday per semester", () => {
    for (const w of RETAKE_WEEKS) expect(new Date(`${w.weekOf}T00:00:00Z`).getUTCDay()).toBe(1);
    expect(RETAKE_WEEKS.map((w) => [w.semester, w.weekOf])).toEqual([["S01", "2027-01-25"], ["S02", "2027-06-21"]]);
  });
  it("is shown until the end of the retake week, then hidden", () => {
    expect(upcomingRetakeWeek("S01", "2026-11-29")?.weekOf).toBe("2027-01-25");
    expect(upcomingRetakeWeek("S01", "2027-01-31")?.weekOf).toBe("2027-01-25");
    expect(upcomingRetakeWeek("S01", "2027-02-01")).toBeNull();
    expect(upcomingRetakeWeek("S03", "2026-11-29")).toBeNull();
  });
});
