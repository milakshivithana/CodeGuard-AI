import picomatch from "picomatch";
import type { GitHubClient, PullRequestRef } from "./app";

const DEFAULT_IGNORE = [
  "**/package-lock.json",
  "**/yarn.lock",
  "**/pnpm-lock.yaml",
  "**/*.lock",
  "**/{node_modules,dist,build,out,.next,coverage,vendor}/**",
  "**/*.{min.js,min.css,map,snap,svg}",
];

const MAX_DIFF_CHARS = 120_000;

export type ChangedFile = {
  path: string;
  /** The diff, with the new file's line number in front of each line. */
  diff: string;
  /** Line numbers that GitHub accepts an inline comment on. */
  commentableLines: Set<number>;
};

export function numberPatch(patch: string) {
  const commentableLines = new Set<number>();
  const output: string[] = [];
  let line = 0;

  for (const raw of patch.split("\n")) {
    const hunk = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (hunk) {
      line = Number(hunk[1]);
      output.push(raw);
    } else if (raw.startsWith("-")) {
      output.push(`      ${raw}`); // removed lines have no new line number
    } else if (!raw.startsWith("\\")) {
      output.push(`${String(line).padStart(5)} ${raw}`);
      commentableLines.add(line);
      line++;
    }
  }

  return { diff: output.join("\n"), commentableLines };
}

export function createIgnoreFilter(extraPatterns: string[] = []) {
  return picomatch([...DEFAULT_IGNORE, ...extraPatterns], { dot: true });
}

export async function getChangedFiles(
  octokit: GitHubClient,
  pr: PullRequestRef,
  extraPatterns: string[] = [],
) {
  const isIgnored = createIgnoreFilter(extraPatterns);
  const allFiles = await octokit.paginate(octokit.rest.pulls.listFiles, {
    ...pr,
    per_page: 100,
  });

  const files: ChangedFile[] = [];
  const tooLarge: string[] = [];
  let totalChars = 0;

  for (const file of allFiles) {
    if (file.status === "removed" || isIgnored(file.filename)) continue;

    // GitHub leaves out the patch for binary files and very large diffs.
    if (!file.patch) {
      if (file.changes > 0) tooLarge.push(file.filename);
      continue;
    }

    const numbered = numberPatch(file.patch);
    if (totalChars + numbered.diff.length > MAX_DIFF_CHARS) {
      tooLarge.push(file.filename);
      continue;
    }
    totalChars += numbered.diff.length;
    files.push({ path: file.filename, ...numbered });
  }

  return { files, tooLarge };
}