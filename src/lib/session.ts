import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

type SessionData = {
  login?: string;
  token?: string;
  // Only used between leaving for GitHub and coming back.
  state?: string;
  verifier?: string;
};

/** Reads the encrypted, httpOnly login cookie. */
export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    password: env("SESSION_SECRET"),
    cookieName: "codeguard_session",
    ttl: 60 * 60 * 8, // GitHub App user tokens also last 8 hours
    cookieOptions: { secure: process.env.NODE_ENV === "production" },
  });
}