import { notFound } from "next/navigation";
import { getRepository } from "@/lib/queries";
import { SEVERITIES, STRICTNESS_LABELS } from "@/lib/review-types";
import { saveSettings } from "./actions";

export default async function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const repo = Number.isInteger(id) ? await getRepository(id) : null;
  if (!repo) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Review rules for {repo.fullName}</h1>

      <form action={saveSettings} className="mt-8 max-w-xl space-y-6">
        <input type="hidden" name="id" value={id} />

        <label className="block">
          <span className="font-medium">Strictness</span>
          <select
            name="minSeverity"
            defaultValue={repo.minSeverity}
            className="mt-2 block w-full rounded-lg border border-current/20 bg-background p-2"
          >
            {SEVERITIES.toReversed().map((severity) => (
              <option key={severity} value={severity}>
                {STRICTNESS_LABELS[severity]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="font-medium">Files to ignore</span>
          <span className="block text-sm opacity-60">One pattern per line, like docs/**</span>
          <textarea
            name="ignorePatterns"
            rows={6}
            defaultValue={repo.ignorePatterns.join("\n")}
            className="mt-2 block w-full rounded-lg border border-current/20 bg-background p-2 font-mono text-sm"
          />
        </label>

        <button className="cursor-pointer rounded-lg bg-foreground px-5 py-2.5 text-background">
          Save rules
        </button>
      </form>
    </main>
  );
}