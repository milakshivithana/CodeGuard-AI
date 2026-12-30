import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { getSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  const session = await getSession();
  session.state = randomBytes(16).toString("hex");
  session.verifier = randomBytes(32).toString("base64url");
  await session.save();

  const url = new URL("https://github.com/login/oauth/authorize");
  url.search = new URLSearchParams({
    client_id: env("GITHUB_CLIENT_ID"),
    redirect_uri: `${request.nextUrl.origin}/api/auth/callback`,
    state: session.state,
    code_challenge: createHash("sha256").update(session.verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return NextResponse.redirect(url);
}