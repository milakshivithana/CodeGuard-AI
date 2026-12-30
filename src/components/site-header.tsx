import Link from "next/link";
import { getSession } from "@/lib/session";

export async function SiteHeader() {
  const { login } = await getSession();

  return (
    <header className="border-b border-current/10">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href={login ? "/dashboard" : "/"} className="font-semibold">
          CodeGuard AI
        </Link>
        {login ? (
          <form action="/api/auth/logout" method="post" className="flex items-center gap-4 text-sm">
            <span className="opacity-60">{login}</span>
            <button className="cursor-pointer hover:underline">Sign out</button>
          </form>
        ) : (
          // A plain <a>, because this leaves the app for github.com.
          <a href="/api/auth/login" className="text-sm hover:underline">
            Sign in with GitHub
          </a>
        )}
      </div>
    </header>
  );
}