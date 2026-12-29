import { App } from "octokit";
import { env } from "@/lib/env";

let app: App | undefined;

function getApp() {
  app ??= new App({
    appId: env("GITHUB_APP_ID"),
    privateKey: Buffer.from(env("GITHUB_PRIVATE_KEY_BASE64"), "base64").toString("utf8"),
  });
  return app;
}

/** An API client limited to the repositories of one installation. */
export function getInstallationClient(installationId: number) {
  return getApp().getInstallationOctokit(installationId);
}

export type GitHubClient = Awaited<ReturnType<typeof getInstallationClient>>;

export type PullRequestRef = { owner: string; repo: string; pull_number: number };