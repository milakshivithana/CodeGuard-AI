import { env } from "@/lib/env";
import { verifySignature } from "@/lib/github/verify";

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

  return Response.json({ received: true }, { status: 202 });
}