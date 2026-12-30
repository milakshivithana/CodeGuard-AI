import { NextResponse, type NextRequest } from "next/server";
import { Octokit } from "octokit";
import { env } from "@/lib/env";
import { getSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const session = await getSession();
  const code = searchParams.get("code");

  // The state must match the one we sent, or someone else started this login.
  if (!code || !session.state || searchParams.get("state") !== session.state) {
    return NextResponse.redirect(`${origin}/?error=login`);
  }

  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env("GITHUB_CLIENT_ID"),
      client_secret: env("GITHUB_CLIENT_SECRET"),
      code,
      code_verifier: session.verifier,
      redirect_uri: `${origin}/api/auth/callback`,
    }),
  });
  const { access_token: token } = await response.json();
  if (!token) return NextResponse.redirect(`${origin}/?error=login`);

  const { data: user } = await new Octokit({ auth: token }).rest.users.getAuthenticated();

  session.login = user.login;
  session.token = token;
  session.state = undefined;
  session.verifier = undefined;
  await session.save();
  return NextResponse.redirect(`${origin}/dashboard`);
}