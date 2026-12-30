const TONES: Record<string, string> = {
  completed: "bg-green-500/15 text-green-700 dark:text-green-400",
  failed: "bg-red-500/15 text-red-700 dark:text-red-400",
  high: "bg-red-500/15 text-red-700 dark:text-red-400",
  medium: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
};

export function Badge({ label }: { label: string }) {
  const tone = TONES[label] ?? "bg-current/10";
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{label}</span>
  );
}