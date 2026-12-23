import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { primaryBtn, secondaryBtn } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-line bg-surface p-8 text-center shadow-card">
        <Image src="/logo.svg" alt="" width={48} height={48} className="mx-auto" />
        <p className="mt-3 text-sm font-semibold text-muted">Error 404</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-accent">Page not found</h1>
        <p className="mt-2 text-base text-muted">
          The page you are looking for does not exist, or it was moved.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/dashboard" className={`${primaryBtn} inline-flex items-center justify-center`}>
            Go to Dashboard
          </Link>
          <Link href="/" className={`${secondaryBtn} inline-flex items-center justify-center`}>
            Go to home page
          </Link>
        </div>
      </div>
    </main>
  );
}