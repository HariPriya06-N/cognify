"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import { inputClass, primaryBtn, secondaryBtn, bannerError } from "@/components/ui";

export default function CreateWorkspaceDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const reset = () => {
    setName("");
    setDescription("");
    setError("");
  };

  const handleCreate = async () => {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.workspace) {
        setError(data?.message || "Could not create the workspace");
        return;
      }
      window.dispatchEvent(new Event("workspaces-changed")); // sidebar list reloads
      toast.success("Workspace created");
      onClose();
      onCreated?.();
      router.push(`/workspaces/${data.workspace.id}`);
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={() => {
        reset();
        onClose();
      }}
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-line bg-surface p-0 text-ink shadow-card-hover backdrop:bg-accent/30 backdrop:backdrop-blur-sm"
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleCreate();
        }}
        className="space-y-4 p-5"
      >
        <h2 className="font-display text-lg font-bold text-accent">New workspace</h2>
        {error && <p role="alert" className={bannerError}>{error}</p>}
        <div>
          <label htmlFor="new-ws-name" className="mb-1 block text-sm font-medium">Name</label>
          <input
            id="new-ws-name"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="For example: React + TS"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="new-ws-desc" className="mb-1 block text-sm font-medium">Description (optional)</label>
          <input
            id="new-ws-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What are you learning here?"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy} className={secondaryBtn}>Cancel</button>
          <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Creating..." : "Create"}</button>
        </div>
      </form>
    </dialog>
  );
}