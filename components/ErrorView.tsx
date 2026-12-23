"use client";
import Link from "next/link";
import { primaryBtn, secondaryBtn } from "@/components/ui";

export default function ErrorView({
  reset,
  digest,
  fullPage = false,
}: {
  reset: () => void;
  digest?: string;
  fullPage?: boolean;
}) {
  return (
    <div className={fullPage ? "flex min-h-screen items-center justify-center px-4 py-12" : "flex justify-center py-12"}>
      <div role="alert" className="w-full max-w-md rounded-lg border border-line bg-surface p-8 text-center shadow-card">
        <p className="text-sm font-semibold text-danger-ink">Something went wrong</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-accent">We could not show this page</h1>
        <p className="mt-2 text-base text-muted">
          This is a problem on our side, not something you did. Try again, or go back to the Dashboard.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button onClick={reset} className={primaryBtn}>Try again</button>
          <Link href="/dashboard" className={`${secondaryBtn} inline-flex items-center justify-center`}>
            Go to Dashboard
          </Link>
        </div>
        {digest && <p className="mt-4 text-sm text-muted">Reference: {digest}</p>}
      </div>
    </div>
  );
}