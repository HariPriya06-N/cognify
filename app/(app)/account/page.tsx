"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import PasswordInput from "@/components/PasswordInput";
import Skeleton from "@/components/Skeleton";
import { useToast } from "@/components/ToastProvider";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import { inputClass, primaryBtn, secondaryBtn, dangerBtn, bannerError, cardClass, iconBtn } from "@/components/ui";

export default function AccountPage() {
  const router = useRouter();
  const toast = useToast();
  useDocumentTitle("Account");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const load = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await fetch("/api/me");
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setFailed(true);
        return;
      }
      const data = await response.json();
      setEmail(data.email);
      setName(data.name);
      setSavedName(data.name);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveName = async () => {
    if (saving) return;
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        setError(data?.message || "Could not save the name");
        return;
      }
      setName(data.name);
      setSavedName(data.name);
      // tells the header and sidebar to show the new name
      window.dispatchEvent(new CustomEvent("profile-changed", { detail: data.name }));
      toast.success("Name saved");
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    if (deleting) return;
    setDeleteError("");
    setDeleting(true);
    try {
      const response = await fetch("/api/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setDeleteError(data?.message || "Could not delete the account");
        setDeleting(false);
        return;
      }
      window.location.href = "/signup"; // full reload, so nothing old stays on screen
    } catch {
      setDeleteError("Network problem. Check your connection and try again.");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }
  if (failed) {
    return (
      <div className="mx-auto max-w-xl space-y-3">
        <p role="alert" className={bannerError}>Could not load your account.</p>
        <button onClick={load} className={secondaryBtn}>Try again</button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/dashboard"))}
          aria-label="Back"
          className={`${iconBtn} shrink-0`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="font-display text-2xl font-extrabold text-accent sm:text-3xl">Account</h1>
      </div>

      <form
        noValidate
        onSubmit={(e) => { e.preventDefault(); saveName(); }}
        className={`${cardClass} space-y-4`}
      >
        <div>
          <label htmlFor="display-name" className="mb-1 block text-sm font-medium">Display name</label>
          <input id="display-name" maxLength={50} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </div>
        <div>
          <p className="text-sm font-medium">Email</p>
          <p className="mt-1 break-all text-base text-muted">{email}</p>
        </div>
        {error && <p role="alert" className={bannerError}>{error}</p>}
        <button type="submit" disabled={saving || !name.trim() || name === savedName} className={primaryBtn}>
          {saving ? "Saving..." : "Save"}
        </button>
      </form>

      <div className="px-2">
        <LogoutButton />
      </div>

      <section className="border-t border-line pt-6">
        <h2 className="font-display text-lg font-bold text-danger-ink">Delete account</h2>
        <p className="mt-1 text-sm text-muted">Removes your workspaces, notes, files and chats for good.</p>
        <button onClick={() => dialogRef.current?.showModal()} className={`${dangerBtn} mt-2 border border-danger-line`}>
          Delete account
        </button>
      </section>

      <dialog
        ref={dialogRef}
        onClose={() => { setPassword(""); setDeleteError(""); }}
        onCancel={(e) => { if (deleting) e.preventDefault(); }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-line bg-surface p-0 text-ink shadow-card-hover backdrop:bg-accent/30 backdrop:backdrop-blur-sm"
      >
        <form noValidate onSubmit={(e) => { e.preventDefault(); deleteAccount(); }} className="space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-accent">Delete your account?</h2>
          <p className="text-sm leading-6 text-muted">This cannot be undone. Enter your password to confirm.</p>
          <div>
            <label htmlFor="delete-password" className="sr-only">Password</label>
            <PasswordInput id="delete-password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {deleteError && <p role="alert" className={bannerError}>{deleteError}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => dialogRef.current?.close()} disabled={deleting} className={secondaryBtn}>Cancel</button>
            <button type="submit" disabled={deleting || !password} className="min-h-11 rounded-lg bg-danger-ink px-4 text-sm font-semibold text-white disabled:opacity-60">
              {deleting ? "Deleting..." : "Delete account"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}