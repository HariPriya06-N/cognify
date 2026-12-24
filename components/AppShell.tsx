"use client";
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar, { type SidebarWorkspace } from "@/components/Sidebar";
import Link from "next/link";

function sectionName(path: string) {
  if (path.startsWith("/dashboard")) return "Dashboard";
  if (path.includes("/history")) return "Chat history";
  if (path.startsWith("/workspaces")) return "Workspace";
  if (path.startsWith("/notes")) return "Note";
  if (path.startsWith("/resources")) return "Resource";
  if (path.startsWith("/account")) return "Account";
  return "Cognify";
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);       // phone and tablet drawer
  const [collapsed, setCollapsed] = useState(false);     // large screens: sidebar hidden
  const [workspaces, setWorkspaces] = useState<SidebarWorkspace[]>([]);
  const [wsLoading, setWsLoading] = useState(true);
  const [wsFailed, setWsFailed] = useState(false);
  const [name, setName] = useState("");

  const loadWorkspaces = useCallback(async () => {
    setWsFailed(false);
    try {
      const response = await fetch("/api/workspaces");
      if (!response.ok) {
        setWsFailed(true);
        return;
      }
      const data = await response.json();
      setWorkspaces(data.workspace ?? []);
    } catch {
      setWsFailed(true);
    } finally {
      setWsLoading(false);
    }
  }, []);

  // reload the list on every page change, and when a page announces a change
  useEffect(() => {
    loadWorkspaces();
  }, [pathname, loadWorkspaces]);

  useEffect(() => {
    window.addEventListener("workspaces-changed", loadWorkspaces);
    return () => window.removeEventListener("workspaces-changed", loadWorkspaces);
  }, [loadWorkspaces]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/me")
      .then(async (r) => {
        // 401: the token is bad or the account is gone, so clear the cookie and leave
        if (r.status === 401) {
          await fetch("/api/logout", { method: "POST" });
          window.location.href = "/login";
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((d) => {
        if (!cancelled && d?.name) setName(d.name);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // the Account page announces a new display name
  useEffect(() => {
    const onProfile = (e: Event) => setName((e as CustomEvent<string>).detail);
    window.addEventListener("profile-changed", onProfile);
    return () => window.removeEventListener("profile-changed", onProfile);
  }, []);

  // remember in this browser whether the sidebar was hidden
  useEffect(() => {
    try {
      if (localStorage.getItem("cognify-sidebar") === "closed") setCollapsed(true);
    } catch {
      // storage can be blocked; the sidebar then simply starts open
    }
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem("cognify-sidebar", next ? "closed" : "open");
    } catch {
      // ignore
    }
  };

  // Esc closes the phone menu
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const initial = (name[0] ?? "U").toUpperCase();
  const iconBtn =
    "-ml-2 h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-line hover:text-ink";

  return (
    <div className="min-h-screen lg:flex">
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[85vw] border-r border-line bg-sidebar transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-60 lg:shrink-0 lg:translate-x-0 lg:self-start ${
          menuOpen ? "translate-x-0" : "-translate-x-full max-lg:invisible"
        } ${collapsed ? "lg:hidden" : ""}`}
      >
        <Sidebar
          workspaces={workspaces}
          loading={wsLoading}
          failed={wsFailed}
          onRetry={loadWorkspaces}
          onNavigate={() => setMenuOpen(false)}
          onClose={() => setMenuOpen(false)}
          userName={name}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 shadow-card sm:px-6 lg:px-8">
          {/* phones and tablets: open the drawer */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className={`${iconBtn} flex lg:hidden`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          {/* large screens: hide or show the sidebar */}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
            aria-expanded={!collapsed}
            className={`${iconBtn} hidden lg:flex`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16" />
            </svg>
          </button>
          <span className="text-sm font-semibold text-ink">{sectionName(pathname)}</span>
          <Link
            href="/account"
            aria-label="Your account"
            title={name}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-ink"
          >
            {initial}
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}