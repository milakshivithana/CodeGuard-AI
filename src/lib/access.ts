import { redirect } from "next/navigation";
import { Octokit } from "octokit";
import { cache } from "react";
import { getSession } from "@/lib/session";

/**
 * Asks GitHub which connected repositories the signed-in user can open.
 * cache() means one page load asks only once, however many queries need it.
 */
export const getAccessibleRepos = cache(async () => {
  const session = await getSession();
  if (!session.token) redirect("/");

  const octokit = new Octokit({ auth: session.token });
  const installations = await octokit.paginate(
    octokit.rest.apps.listInstallationsForAuthenticatedUser,
    { per_page: 100 },
  );

  const lists = await Promise.all(
    installations.map((installation) =>
      octokit.paginate(octokit.rest.apps.listInstallationReposForAuthenticatedUser, {
        installation_id: Number(installation.id),
        per_page: 100,
      }),
    ),
  );

  return lists.flat().map((repo) => ({
    id: Number(repo.id),
    canEdit: repo.permissions?.push ?? false,
  }));
});