import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createIgnoreFilter, numberPatch } from "../src/lib/github/diff";
import { verifySignature } from "../src/lib/github/verify";
import { calculateScore } from "../src/lib/score";

describe("verifySignature", () => {
  const body = '{"action":"opened"}';
  const signature = "sha256=" + createHmac("sha256", "secret").update(body).digest("hex");

  it("accepts a body signed with the right secret", () => {
    expect(verifySignature(body, signature, "secret")).toBe(true);
  });

  it("rejects a changed body, a wrong secret and a missing signature", () => {
    expect(verifySignature(body + " ", signature, "secret")).toBe(false);
    expect(verifySignature(body, signature, "other")).toBe(false);
    expect(verifySignature(body, null, "secret")).toBe(false);
  });
});

describe("numberPatch", () => {
  it("numbers new and unchanged lines, but not removed ones", () => {
    const { diff, commentableLines } = numberPatch("@@ -5,2 +5,3 @@\n a\n-b\n+c\n+d");
    expect([...commentableLines]).toEqual([5, 6, 7]);
    expect(diff).toContain("    6 +c");
    expect(diff).toContain("      -b");
  });
});

describe("createIgnoreFilter", () => {
  it("ignores lockfiles, build output and custom patterns", () => {
    const isIgnored = createIgnoreFilter(["docs/**"]);
    expect(isIgnored("package-lock.json")).toBe(true);
    expect(isIgnored("web/dist/app.js")).toBe(true);
    expect(isIgnored("docs/guide.md")).toBe(true);
    expect(isIgnored("src/app.ts")).toBe(false);
  });
});

describe("calculateScore", () => {
  it("runs from 10 for clean code down to a minimum of 1", () => {
    expect(calculateScore([])).toBe(10);
    expect(calculateScore([{ severity: "high" }])).toBe(7);
    expect(calculateScore(Array(9).fill({ severity: "high" }))).toBe(1);
  });
});