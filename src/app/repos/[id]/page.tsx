import Link from "next/link";
import { notFound } from "next/navigation";
import { IssueBreakdown } from "@/components/issue-breakdown";
import { ScoreChart } from "@/components/score-chart";
import { getIssueBreakdown, getRepository, getScoreTrend } from "@/lib/queries";

export default async function RepoPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const repo = Number.isInteger(id) ? await getRepository(id) : null;
  if (!repo) notFound();

  const [trend, issues] = await Promise.all([getScoreTrend(id), getIssueBreakdown(id)]);

  return (
    <main className="mx-auto w-full max-w-5xl space-y-10 px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{repo.fullName}</h1>
        <Link href={`/repos/${id}/settings`} className="text-sm hover:underline">
          Review rules
        </Link>
      </div>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Code quality score</h2>
        {trend.length > 0 ? (
          <ScoreChart data={trend} />
        ) : (
          <p className="opacity-70">No scored reviews yet.</p>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Most common issues</h2>
        <IssueBreakdown issues={issues} />
      </section>
    </main>
  );
}