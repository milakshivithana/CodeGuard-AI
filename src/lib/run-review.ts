import { eq } from "drizzle-orm";
import { db } from "@/db";
import { findings, repositories, reviews } from "@/db/schema";
import { reviewCode, type AiReview } from "@/lib/ai/review-code";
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

  try {
    await db.update(reviews).set({ status: "processing" }).where(eq(reviews.id, reviewId));

    const octokit = await getInstallationClient(repository.installationId);
    const { files, tooLarge } = await getChangedFiles(octokit, pr);

    const result: AiReview =
      files.length > 0
        ? await reviewCode(review.prTitle, files)
        : { summary: "No reviewable code changes.", findings: [] };

    await db.transaction(async (tx) => {
      // A retry replaces whatever an earlier attempt saved.
      await tx.delete(findings).where(eq(findings.reviewId, reviewId));
      if (result.findings.length > 0) {
        await tx
          .insert(findings)
          .values(result.findings.map((finding) => ({ ...finding, reviewId })));
      }
      await tx
        .update(reviews)
        .set({ status: "completed", summary: result.summary, completedAt: new Date() })
        .where(eq(reviews.id, reviewId));
    });
    console.log(`Review ${reviewId}: ${result.findings.length} findings, ${tooLarge.length} files skipped`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Review ${reviewId} failed:`, message);
    await db
      .update(reviews)
      .set({ status: "failed", error: message })
      .where(eq(reviews.id, reviewId));
  }
}