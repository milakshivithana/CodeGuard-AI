import type { Finding } from "@/lib/ai/review-code";
import type { GitHubClient, PullRequestRef } from "./app";
import type { ChangedFile } from "./diff";

/** Two findings with the same key count as the same problem. */
export function findingKey(finding: { file: string; issueType: string }) {
  return `${finding.file}|${finding.issueType}`;
}

/** Keeps findings that are on a line in the diff and were not raised before. */
export function selectInlineFindings(
  findings: Finding[],
  files: ChangedFile[],
  alreadyRaised: Set<string>,
) {
  const linesByFile = new Map(files.map((file) => [file.path, file.commentableLines]));
  return findings.filter(
    (finding) =>
      linesByFile.get(finding.file)?.has(finding.line) &&
      !alreadyRaised.has(findingKey(finding)),
  );
}

export async function postInlineComments(
  octokit: GitHubClient,
  pr: PullRequestRef,
  headSha: string,
  findings: Finding[],
) {
  if (findings.length === 0) return;

  await octokit.rest.pulls.createReview({
    ...pr,
    commit_id: headSha,
    event: "COMMENT",
    comments: findings.map((finding) => ({
      path: finding.file,
      line: finding.line,
      side: "RIGHT", // the new version of the file
      body: `**${finding.title}** (${finding.category}, ${finding.severity})\n\n${finding.explanation}\n\n**Fix:** ${finding.suggestion}`,
    })),
  });
}