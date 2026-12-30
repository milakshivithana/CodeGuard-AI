import { and, desc, eq, inArray } from "drizzle-orm";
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