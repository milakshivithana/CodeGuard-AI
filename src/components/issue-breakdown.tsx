type Props = { issues: { issueType: string; total: number }[] };

export function IssueBreakdown({ issues }: Props) {
  if (issues.length === 0) return <p className="opacity-70">No issues found yet.</p>;
  const largest = issues[0].total;

  return (
    <ul className="space-y-3">
      {issues.map(({ issueType, total }) => (
        <li key={issueType} className="grid grid-cols-[12rem_1fr_2rem] items-center gap-3 text-sm">
          <span className="capitalize">{issueType.replaceAll("-", " ")}</span>
          <div
            className="h-3 rounded-r bg-blue-500"
            style={{ width: `${(total / largest) * 100}%` }}
          />
          <span className="text-right tabular-nums">{total}</span>
        </li>
      ))}
    </ul>
  );
}