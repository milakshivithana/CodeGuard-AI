import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">CodeGuard AI</h1>
      <p className="mt-4 text-lg opacity-70">
        An AI first-pass reviewer for your GitHub pull requests.
      </p>
      <Link
        href="/dashboard"
        className="mt-8 inline-block rounded-lg bg-foreground px-5 py-2.5 text-background"
      >
        Open dashboard
      </Link>
    </main>
  );
}