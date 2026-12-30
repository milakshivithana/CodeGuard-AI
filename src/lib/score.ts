import type { Severity } from "@/lib/review-types";

const PENALTY: Record<Severity, number> = { high: 3, medium: 1.5, low: 0.5 };

/** 10 is clean. The same findings always give the same score. */
export function calculateScore(findings: { severity: Severity }[]) {
  const lost = findings.reduce((sum, finding) => sum + PENALTY[finding.severity], 0);
  return Math.max(1, Math.round(10 - lost));
}