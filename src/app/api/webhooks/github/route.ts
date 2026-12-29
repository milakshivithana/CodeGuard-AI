import { after } from "next/server";
import { env } from "@/lib/env";
import { queueReview, syncRepositories } from "@/lib/github/events";
import { verifySignature } from "@/lib/github/verify";
import { runReview } from "@/lib/run-review";

// Seconds the background review may run after the response is sent.
export const maxDuration = 300;

export async function POST(request: Request) {
  // Read the raw text: the signature covers the exact bytes GitHub sent.
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifySignature(rawBody, signature, env("GITHUB_WEBHOOK_SECRET"))) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = request.headers.get("x-github-event");
  const payload = JSON.parse(rawBody);
  console.log(`Webhook received: ${event}.${payload.action ?? ""}`);

  if (event === "installation" || event === "installation_repositories") {
    await syncRepositories(payload);
  }

  if (event === "pull_request") {
    const reviewId = await queueReview(payload);
    // Reply to GitHub now and run the slow part afterwards.
    if (reviewId) after(() => runReview(reviewId));
  }

  return Response.json({ received: true }, { status: 202 });
}