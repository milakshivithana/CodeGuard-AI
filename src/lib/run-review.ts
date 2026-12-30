import { and, desc, eq, isNotNull, ne } from "drizzle-orm";
import { db } from "@/db";
import { findings, repositories, reviews } from "@/db/schema";
import { reviewCode, type AiReview } from "@/lib/ai/review-code";
import { getInstallationClient } from "@/lib/github/app";
import { buildSummaryComment, postSummaryComment } from "@/lib/github/comment";
import { getChangedFiles } from "@/lib/github/diff";
import { findingKey, postInlineComments, selectInlineFindings } from "@/lib/github/inline";
import { SEVERITIES } from "@/lib/review-types";
import { calculateScore } from "@/lib/score";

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
    const { files, tooLarge } = await getChangedFiles(
      octokit,
      pr,
      repository.ignorePatterns,
    );

    const result: AiReview =
      files.length > 0
        ? await reviewCode(review.prTitle, files)
        : { summary: "No reviewable code changes.", findings: [] };

    // SEVERITIES runs from high to low, so keep everything up to the chosen level.
    const allowed = SEVERITIES.slice(0, SEVERITIES.indexOf(repository.minSeverity) + 1);
    result.findings = result.findings.filter((finding) => allowed.includes(finding.severity));

    const score = calculateScore(result.findings);

    // Reuse the comment from an earlier review of the same pull request.
    const [previous] = await db
      .select({ commentId: reviews.commentId })
      .from(reviews)
      .where(
        and(
          eq(reviews.repositoryId, repository.id),
          eq(reviews.prNumber, review.prNumber),
          isNotNull(reviews.commentId),
        ),
      )
      .orderBy(desc(reviews.id))
      .limit(1);

    const commentId = await postSummaryComment(
      octokit,
      pr,
      buildSummaryComment(result, score, review.headSha, tooLarge),
      previous?.commentId ?? null,
    );

    // Findings from earlier reviews of this pull request already have a comment.
    const earlier = await db
      .select({ file: findings.file, issueType: findings.issueType })
      .from(findings)
      .innerJoin(reviews, eq(findings.reviewId, reviews.id))
      .where(
        and(
          eq(reviews.repositoryId, repository.id),
          eq(reviews.prNumber, review.prNumber),
          ne(reviews.id, reviewId),
        ),
      );
    const inline = selectInlineFindings(result.findings, files, new Set(earlier.map(findingKey)));
    try {
      await postInlineComments(octokit, pr, review.headSha, inline);
    } catch (error) {
      // The summary is already posted, so a problem here should not fail the review.
      console.error(`Review ${reviewId}: inline comments failed:`, error);
    }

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
        .set({
          status: "completed",
          summary: result.summary,
          score,
          commentId,
          completedAt: new Date(),
        })
        .where(eq(reviews.id, reviewId));
    });
    console.log(`Review ${reviewId} posted with ${result.findings.length} findings`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Review ${reviewId} failed:`, message);
    await db
      .update(reviews)
      .set({ status: "failed", error: message })
      .where(eq(reviews.id, reviewId));
  }
}