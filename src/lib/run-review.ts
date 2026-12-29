import { eq } from "drizzle-orm";
import { db } from "@/db";
import { repositories, reviews } from "@/db/schema";
import { getInstallationClient } from "@/lib/github/app";
import { getChangedFiles } from "@/lib/github/diff";

export async function runReview(reviewId: number) {
  const [row] = await db
    .select({ review: reviews, repository: repositories })
    .from(reviews)
    .innerJoin(repositories, eq(reviews.repositoryId, repositories.id))
    .where(eq(reviews.id, reviewId));
  if (!row) return;

  const { review, repository } = row;
  const [owner, repo] = repository.fullName.split("/");
  const pr = { owner, repo, pull_number: review.prNumber };

  const octokit = await getInstallationClient(repository.installationId);
  const { files, tooLarge } = await getChangedFiles(octokit, pr);

  for (const file of files) console.log(`\n--- ${file.path}\n${file.diff}`);
  console.log(`${files.length} files to review, ${tooLarge.length} too large`);
}