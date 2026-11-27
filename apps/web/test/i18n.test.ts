import { describe, expect, it } from "vitest";
import { en, fr } from "@/i18n/messages";
import { formatGrade, formatRequired, parseUserNumber } from "@/i18n/format";

describe("i18n", () => {
  it("has the same keys in both languages, all non-empty", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    for (const v of [...Object.values(fr), ...Object.values(en)]) expect(v.trim()).not.toBe("");
  });
  it("formats numbers per locale without changing the value", () => {
    expect(formatGrade(12.5, "fr")).toBe("12,5");
    expect(formatGrade(12.5, "en")).toBe("12.5");
    expect(formatGrade(32 / 3, "fr")).toBe("10,67");
    expect(formatGrade(null, "fr")).toBe("—");
  });
  it("rounds required grades up", () => {
    expect(formatRequired(34 / 3, "en")).toBe("11.34"); // 11.333… → 11.34
    expect(formatRequired(18, "en")).toBe("18");
    expect(formatRequired(13.2, "en")).toBe("13.2"); // no float-noise bump to 13.21
  });
  it("parses user numbers with comma or dot", () => {
    expect(parseUserNumber("12,5")).toBe(12.5);
    expect(parseUserNumber(" 14 ")).toBe(14);
    expect(parseUserNumber("-1")).toBeNull();
    expect(parseUserNumber("abc")).toBeNull();
    expect(parseUserNumber("")).toBeNull();
  });
});
