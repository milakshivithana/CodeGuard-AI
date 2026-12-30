import Link from "next/link";
import { Badge } from "@/components/badge";
import { getRecentReviews, getRepositories } from "@/lib/queries";

export default async function DashboardPage() {
  const [repos, recent] = await Promise.all([getRepositories(), getRecentReviews()]);

  return (
    <main className="mx-auto w-full max-w-5xl space-y-10 px-6 py-10">
      <section>
        <h1 className="text-2xl font-semibold">Repositories</h1>
        {repos.length === 0 && (
          <p className="mt-3 opacity-70">
            No repositories yet. Install the GitHub App on one to connect it.
          </p>
        )}
        <ul className="mt-3 divide-y divide-current/10">
          {repos.map((repo) => (
            <li key={repo.id} className="flex items-center justify-between py-3">
              <Link href={`/repos/${repo.id}`} className="hover:underline">
                {repo.fullName}
              </Link>
              <span className="text-sm opacity-60">{repo.isPrivate ? "Private" : "Public"}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Recent reviews</h2>
        {recent.length === 0 && (
          <p className="mt-3 opacity-70">Open a pull request to get your first review.</p>
        )}
        <ul className="mt-3 divide-y divide-current/10">
          {recent.map(({ review, repoName }) => (
            <li key={review.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <Link href={`/reviews/${review.id}`} className="font-medium hover:underline">
                  {review.prTitle}
                </Link>
                <p className="text-sm opacity-60">
                  {repoName} #{review.prNumber} by {review.prAuthor},{" "}
                  {review.createdAt.toLocaleDateString("en-GB")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {review.score !== null && (
                  <span className="font-medium tabular-nums">{review.score}/10</span>
                )}
                <Badge label={review.status} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}