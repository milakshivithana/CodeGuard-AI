export const CATEGORIES = ["bug", "security", "performance", "suggestion"] as const;
export const SEVERITIES = ["high", "medium", "low"] as const;

// A fixed list, so the dashboard can count the same mistake across many PRs.
export const ISSUE_TYPES = [
  "sql-injection",
  "xss",
  "hardcoded-secret",
  "missing-auth-check",
  "unvalidated-input",
  "missing-error-handling",
  "null-reference",
  "race-condition",
  "logic-error",
  "n-plus-one-query",
  "inefficient-code",
  "unused-code",
  "duplicated-code",
  "naming",
  "other",
] as const;

/** Strictness is the lowest severity that still gets reported. */
export const STRICTNESS_LABELS: Record<Severity, string> = {
  low: "Strict: report everything",
  medium: "Balanced: medium and high severity",
  high: "Relaxed: high severity only",
};

export type Category = (typeof CATEGORIES)[number];
export type Severity = (typeof SEVERITIES)[number];