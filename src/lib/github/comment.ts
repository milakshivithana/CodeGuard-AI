import type { AiReview, Finding } from "@/lib/ai/review-code";
import type { Category } from "@/lib/review-types";
import type { GitHubClient, PullRequestRef } from "./app";

const SECTIONS: Record<Category, string> = {
  bug: "🐛 Bugs",
  security: "🔒 Security risks",
  performance: "⚡ Performance issues",
  suggestion: "💡 Suggestions",
};

function formatFinding(finding: Finding) {
  return [
    `- **${finding.title}** (${finding.severity}) in \`${finding.file}:${finding.line}\``,
    `  ${finding.explanation}`,
    `  **Fix:** ${finding.suggestion}`,
  ].join("\n");
}

export function buildSummaryComment(
  review: AiReview,
  score: number,
  headSha: string,
  tooLarge: string[],
) {
  const parts = [`## CodeGuard AI review: ${score}/10`, review.summary];

  if (review.findings.length === 0) parts.push("✅ No issues found.");

  for (const [category, heading] of Object.entries(SECTIONS)) {
    const matches = review.findings.filter((finding) => finding.category === category);
    if (matches.length > 0) {
      parts.push(`### ${heading}`, matches.map(formatFinding).join("\n"));
    }
  }

  if (tooLarge.length > 0) {
    const names = tooLarge.map((path) => `\`${path}\``).join(", ");
    parts.push(`⚠️ Too large to review: ${names}`);
  }

  parts.push(`<sub>Reviewed commit ${headSha.slice(0, 7)}. AI can be wrong, so check before you merge.</sub>`);
  return parts.join("\n\n");
}

/** Updates the PR's existing comment if there is one, so pushes don't pile up comments. */
export async function postSummaryComment(
  octokit: GitHubClient,
  { owner, repo, pull_number }: PullRequestRef,
  body: string,
  existingCommentId: number | null,
) {
  if (existingCommentId) {
    try {
      await octokit.rest.issues.updateComment({ owner, repo, comment_id: existingCommentId, body });
      return existingCommentId;
    } catch (error) {
      // 404 means someone deleted the comment, so fall through and post a new one.
      if ((error as { status?: number }).status !== 404) throw error;
    }
  }

  const { data } = await octokit.rest.issues.createComment({
    owner,
    repo,
    issue_number: pull_number,
    body,
  });
  return Number(data.id);
}