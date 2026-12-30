import { and, asc, avg, count, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { findings, repositories, reviews } from "@/db/schema";
import { getAccessibleRepos } from "@/lib/access";

/** Every query below adds this condition, so nobody sees another user's data. */
async function isAccessible() {
  const repos = await getAccessibleRepos();
  return inArray(
    repositories.id,
    repos.map((repo) => repo.id),
  );
}

export async function getRepositories() {
  return db
    .select()
    .from(repositories)
    .where(and(eq(repositories.active, true), await isAccessible()))
    .orderBy(repositories.fullName);
}

export async function getRecentReviews() {
  return db
    .select({ review: reviews, repoName: repositories.fullName })
    .from(reviews)
    .innerJoin(repositories, eq(reviews.repositoryId, repositories.id))
    .where(await isAccessible())
    .orderBy(desc(reviews.createdAt))
    .limit(50);
}

export async function getReview(id: number) {
  const [row] = await db
    .select({ review: reviews, repoName: repositories.fullName })
    .from(reviews)
    .innerJoin(repositories, eq(reviews.repositoryId, repositories.id))
    .where(and(eq(reviews.id, id), await isAccessible()));
  if (!row) return null;

  const items = await db
    .select()
    .from(findings)
    .where(eq(findings.reviewId, id))
    .orderBy(findings.file, findings.line);
  return { ...row, findings: items };
}

export async function getRepository(id: number) {
  const [repo] = await db
    .select()
    .from(repositories)
    .where(and(eq(repositories.id, id), await isAccessible()));
  return repo ?? null;
}

/** Average score per day. Call getRepository first: it does the access check. */
export async function getScoreTrend(repositoryId: number) {
  const day = sql<string>`to_char(${reviews.createdAt}, 'YYYY-MM-DD')`;
  const rows = await db
    .select({ day, score: avg(reviews.score) })
    .from(reviews)
    .where(and(eq(reviews.repositoryId, repositoryId), isNotNull(reviews.score)))
    .groupBy(day)
    .orderBy(asc(day));
  return rows.map((row) => ({ day: row.day, score: Number(Number(row.score).toFixed(1)) }));
}
/** The most common problems. Call getRepository first: it does the access check. */
export async function getIssueBreakdown(repositoryId: number) {
  const total = count();
  return db
    .select({ issueType: findings.issueType, total })
    .from(findings)
    .innerJoin(reviews, eq(findings.reviewId, reviews.id))
    .where(eq(reviews.repositoryId, repositoryId))
    .groupBy(findings.issueType)
    .orderBy(desc(total))
    .limit(10);
}