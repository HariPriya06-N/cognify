import Link from "next/link";

export default function SiteHeader() {
  return (
    <header className="border-b border-line bg-page">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8 2xl:max-w-7xl">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="h-6 w-6 rounded-md bg-accent" aria-hidden="true" />
          <span className="text-base font-semibold tracking-tight">Cognify</span>
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link
            href="/login"
            className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover"
          >
            Sign up
          </Link>
        </nav>
      </div>
    </header>
  );
}