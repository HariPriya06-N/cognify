"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { iconBtn } from "@/components/ui";
import { usePathname } from "next/navigation";
import Skeleton from "@/components/Skeleton";
import LogoutButton from "@/components/LogoutButton";
import CreateWorkspaceDialog from "@/components/CreateWorkspaceDialog";

export type SidebarWorkspace = { id: string; name: string };

type Props = {
  workspaces: SidebarWorkspace[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onNavigate: () => void;
  onClose: () => void;
  userName: string;
};

const itemBase =
  "flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-150";
const itemOn = "bg-accent-soft font-semibold text-accent shadow-[inset_3px_0_0_var(--color-accent)]";
const itemOff = "text-muted hover:bg-sidebar hover:text-ink";
export default function Sidebar({
  workspaces,
  loading,
  failed,
  onRetry,
  onNavigate,
  onClose,
  userName,
}: Props) {
  const pathname = usePathname();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-1 overflow-y-auto px-3 py-5">
      <div className="flex items-center justify-between px-2 pb-3">
        <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-2.5">
          <Image src="/logo.svg" alt="" width={32} height={32} />
          <span className="font-display text-lg font-extrabold text-accent">Cognify</span>
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className={`${iconBtn} lg:hidden`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <Link
        href="/dashboard"
        onClick={onNavigate}
        aria-current={pathname === "/dashboard" ? "page" : undefined}
        className={`${itemBase} ${pathname === "/dashboard" ? itemOn : itemOff}`}
      >
        Dashboard
      </Link>

      <div className="flex items-center justify-between pb-1 pl-2.5 pt-5">
        <p className="text-sm font-semibold text-muted">Workspaces</p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          aria-label="New workspace"
          title="New workspace"
          className={iconBtn}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

      {loading && (
        <div className="space-y-2 px-1">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      )}

      {!loading && failed && (
        <div className="px-2.5 text-sm text-danger-ink">
          <p>Couldn&apos;t load workspaces.</p>
          <button type="button" onClick={onRetry} className="mt-1 font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {!loading && !failed && workspaces.length === 0 && (
        <p className="px-2.5 text-sm text-muted">No workspaces yet.</p>
      )}

      {!loading &&
        workspaces.map((ws) => {
          const active = pathname.startsWith(`/workspaces/${ws.id}`);
          return (
            <Link
              key={ws.id}
              href={`/workspaces/${ws.id}`}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`${itemBase} ${active ? itemOn : itemOff}`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${active ? "bg-accent" : "bg-line-strong"}`}
                aria-hidden="true"
              />
              <span className="truncate">{ws.name}</span>
            </Link>
          );
        })}

      <div className="flex-1" />

      <div className="border-t border-line px-2 pt-3">
        <Link href="/account" onClick={onNavigate} className="block truncate py-1 text-sm font-semibold hover:text-accent">
          {userName || "Your account"}
        </Link>
        <LogoutButton />
      </div>
      <CreateWorkspaceDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={onNavigate} />
    </nav>
  );
}