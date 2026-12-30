import { desc, eq } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { findings, repositories, reviews } from "@/db/schema";

export async function getRepositories() {
  await connection(); // always read fresh data, never at build time
  return db
    .select()
    .from(repositories)
    .where(eq(repositories.active, true))
    .orderBy(repositories.fullName);
}

export async function getRecentReviews() {
  await connection();
  return db
    .select({ review: reviews, repoName: repositories.fullName })
    .from(reviews)
    .innerJoin(repositories, eq(reviews.repositoryId, repositories.id))
    .orderBy(desc(reviews.createdAt))
    .limit(50);
}

export async function getReview(id: number) {
  await connection();
  const [row] = await db
    .select({ review: reviews, repoName: repositories.fullName })
    .from(reviews)
    .innerJoin(repositories, eq(reviews.repositoryId, repositories.id))
    .where(eq(reviews.id, id));
  if (!row) return null;

  const items = await db
    .select()
    .from(findings)
    .where(eq(findings.reviewId, id))
    .orderBy(findings.file, findings.line);
  return { ...row, findings: items };
}