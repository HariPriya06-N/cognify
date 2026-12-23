import Link from "next/link";
import Image from "next/image";

export default function SiteHeader() {
  return (
    <header className="border-b border-line bg-page">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8 2xl:max-w-7xl">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/logo.svg" alt="" width={32} height={32} />
          <span className="font-display text-lg font-extrabold text-accent">Cognify</span>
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