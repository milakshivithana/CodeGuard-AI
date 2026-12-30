type Props = { searchParams: Promise<{ error?: string }> };

export default async function Home({ searchParams }: Props) {
  const { error } = await searchParams;

  return (
    <main className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">CodeGuard AI</h1>
      <p className="mt-4 text-lg opacity-70">
        An AI first-pass reviewer for your GitHub pull requests.
      </p>
      {error && <p className="mt-6 text-red-600">Sign-in did not finish. Please try again.</p>}
      <a
        href="/api/auth/login"
        className="mt-8 inline-block rounded-lg bg-foreground px-5 py-2.5 text-background"
      >
        Sign in with GitHub
      </a>
    </main>
  );
}