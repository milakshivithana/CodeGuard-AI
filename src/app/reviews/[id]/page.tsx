import { notFound } from "next/navigation";
import { Badge } from "@/components/badge";
import { getReview } from "@/lib/queries";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const data = await getReview(id);
  if (!data) notFound();
  const { review, repoName, findings } = data;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{review.prTitle}</h1>
        <Badge label={review.status} />
      </div>
      <a
        href={`https://github.com/${repoName}/pull/${review.prNumber}`}
        className="text-sm opacity-60 hover:underline"
      >
        {repoName} #{review.prNumber}
      </a>
      {review.summary && <p className="mt-4">{review.summary}</p>}
      {review.error && <p className="mt-4 text-red-600">{review.error}</p>}

      <ul className="mt-8 space-y-4">
        {findings.map((finding) => (
          <li key={finding.id} className="rounded-lg border border-current/15 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-medium">{finding.title}</h2>
              <Badge label={finding.severity} />
              <Badge label={finding.category} />
            </div>
            <code className="text-sm opacity-60">
              {finding.file}:{finding.line}
            </code>
            <p className="mt-2">{finding.explanation}</p>
            <p className="mt-1">
              <strong>Fix:</strong> {finding.suggestion}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}