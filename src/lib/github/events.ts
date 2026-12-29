import { eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { repositories, reviews } from "@/db/schema";

type WebhookRepo = { id: number; full_name: string; private: boolean };

export type InstallationPayload = {
  action: string;
  installation: { id: number };
  repositories?: WebhookRepo[];
  repositories_added?: WebhookRepo[];
  repositories_removed?: WebhookRepo[];
};

export type PullRequestPayload = {
  action: string;
  installation: { id: number };
  repository: WebhookRepo;
  pull_request: {
    number: number;
    title: string;
    draft: boolean;
    user: { login: string };
    head: { sha: string };
  };
};

const REVIEW_ACTIONS = ["opened", "synchronize", "reopened", "ready_for_review"];

async function saveRepository(repo: WebhookRepo, installationId: number) {
  const values = {
    installationId,
    fullName: repo.full_name,
    isPrivate: repo.private,
    active: true,
  };
  await db
    .insert(repositories)
    .values({ id: repo.id, ...values })
    .onConflictDoUpdate({ target: repositories.id, set: values });
}

/** Keeps the repositories table in step with where the App is installed. */
export async function syncRepositories(payload: InstallationPayload) {
  const installationId = payload.installation.id;

  if (payload.action === "deleted") {
    await db
      .update(repositories)
      .set({ active: false })
      .where(eq(repositories.installationId, installationId));
    return;
  }

  const added =
    payload.action === "created" ? payload.repositories : payload.repositories_added;
  for (const repo of added ?? []) await saveRepository(repo, installationId);

  const removedIds = (payload.repositories_removed ?? []).map((repo) => repo.id);
  if (removedIds.length > 0) {
    await db
      .update(repositories)
      .set({ active: false })
      .where(inArray(repositories.id, removedIds));
  }
}

/** Saves a queued review and returns its id, or null if there is nothing to do. */
export async function queueReview(payload: PullRequestPayload) {
  const pr = payload.pull_request;
  if (!REVIEW_ACTIONS.includes(payload.action) || pr.draft) return null;

  await saveRepository(payload.repository, payload.installation.id);

  const [review] = await db
    .insert(reviews)
    .values({
      repositoryId: payload.repository.id,
      prNumber: pr.number,
      prTitle: pr.title,
      prAuthor: pr.user.login,
      headSha: pr.head.sha,
    })
    // Redelivering a webhook retries a review that never finished,
    // and does nothing if it already completed.
    .onConflictDoUpdate({
      target: [reviews.repositoryId, reviews.prNumber, reviews.headSha],
      set: { status: "queued", error: null },
      setWhere: ne(reviews.status, "completed"),
    })
    .returning({ id: reviews.id });

  return review?.id ?? null;
}