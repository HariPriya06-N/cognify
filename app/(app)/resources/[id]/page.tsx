"use client";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import AskAIPanel from "@/components/AskAIPanel";
import SummarizeButton from "@/components/SummarizeButton";
import SplitLayout from "@/components/SplitLayout";
import Skeleton from "@/components/Skeleton";
import { useToast } from "@/components/ToastProvider";
import { inputClass, selectClass, primaryBtn, secondaryBtn, bannerError, bannerNotice, backBtn } from "@/components/ui";

type Resource = {
  id: string;
  title: string;
  type: string;
  status: string;
  url: string;
  workspaceId: string;
};

const TYPE_LABEL: Record<string, string> = { PDF: "PDF", VIDEO: "Video", ARTICLE: "Article" };

// Turns a normal YouTube link into an embed link, or returns null
function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    let videoId: string | null = null;
    if (u.hostname === "youtu.be") {
      videoId = u.pathname.slice(1);
    } else if (u.hostname === "youtube.com" || u.hostname.endsWith(".youtube.com")) {
      if (u.pathname === "/watch") {
        videoId = u.searchParams.get("v");
      } else if (u.pathname.startsWith("/embed/") || u.pathname.startsWith("/shorts/")) {
        videoId = u.pathname.split("/")[2];
      }
    }
    if (!videoId || !/^[\w-]{11}$/.test(videoId)) {
      return null;
    }
    return `https://www.youtube.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

type Note = {
  id: string;
  title: string;
  resourceId: string | null;
};

export default function ResourceViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [resource, setResource] = useState<Resource | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [notesFailed, setNotesFailed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadResource = async () => {
    setLoadFailed(false);
    try {
      const response = await fetch(`/api/resources/${id}`);
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (response.status === 404) {
        setNotFound(true);
        return;
      }
      if (!response.ok) {
        setLoadFailed(true);
        return;
      }
      const data = await response.json();
      setResource(data.getResource);
      setSignedUrl(data.signedUrl);
      // remember this resource as "where I left off" (never blocks the page)
      fetch(`/api/workspaces/${data.getResource.workspaceId}/checkpoint`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId: id }),
      }).catch((error) => console.error("Checkpoint not saved", error));
    } catch {
      setLoadFailed(true);
    }
  };

  useEffect(() => {
    loadResource();
  }, [id]);

  useEffect(() => {
    if (!resource) return;
    const workspaceId = resource.workspaceId;
    fetch(`/api/workspaces/${workspaceId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((w) => {
        if (w) setWorkspaceName(w.name);
      })
      .catch(() => {});
    const getNotes = async () => {
      setNotesFailed(false);
      try {
        const response = await fetch(`/api/workspaces/${workspaceId}/notes`);
        if (!response.ok) {
          setNotesFailed(true);
          return;
        }
        const data = await response.json();
        setNotes(data.getNotes.filter((n: Note) => n.resourceId === id));
      } catch {
        setNotesFailed(true);
      }
    };
    getNotes();
  }, [resource?.workspaceId, id]);

  const handleStatusChange = async (newStatus: string) => {
    setError("");
    try {
      const response = await fetch(`/api/resources/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.message || "Could not update the status");
        return;
      }
      const data = await response.json();
      setResource(data.updateResource);
      toast.success("Status updated");
    } catch {
      setError("Network problem. Check your connection and try again.");
    }
  };

  const handleCreateNote = async () => {
    if (!resource || busy) {
      return;
    }
    setError("");
    if (!noteTitle.trim()) {
      setError("Enter a title for the note");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(
        `/api/workspaces/${resource.workspaceId}/notes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: noteTitle, resourceId: id }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.newNote) {
        setError(data?.message || "Could not create the note");
        return;
      }
      toast.success("Note created");
      router.push(`/notes/${data.newNote.id}`);
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (notFound) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-line bg-surface p-6 text-center shadow-card">
        <h1 className="text-lg font-semibold">Resource not found</h1>
        <p className="mt-2 text-sm text-muted">It may have been deleted, or the link is wrong.</p>
        <Link href="/dashboard" className={`${secondaryBtn} mt-4 inline-flex items-center`}>Go to Dashboard</Link>
      </div>
    );
  }
  if (loadFailed) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-xl border border-line bg-surface p-6 text-center shadow-card">
        <p role="alert" className={bannerError}>Could not load this resource.</p>
        <button onClick={loadResource} className={secondaryBtn}>Try again</button>
      </div>
    );
  }
  if (!resource) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-11 w-28" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const embedUrl = resource.type === "VIDEO" ? getYouTubeEmbedUrl(resource.url) : null;
  const linkIsValid = /^https?:\/\//i.test(resource.url);

  const mainContent = (
    <div>
      <button
        onClick={() =>
          router.push(
            `/workspaces/${resource.workspaceId}?tab=resources&highlight=${resource.id}`,
          )
        }
        className={backBtn}
      >
        ← Back
      </button>

      {/* title, type, status, summarize */}
      <div className="rounded-xl border border-line bg-surface p-4 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="min-w-0 break-words text-xl font-semibold sm:text-2xl">{resource.title}</h1>
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-sm font-semibold text-accent-ink">
            {TYPE_LABEL[resource.type] ?? resource.type}
          </span>
        </div>
        <div className="mt-4 sm:w-52">
          <label htmlFor="resource-status" className="mb-1 block text-sm font-semibold text-muted">Status</label>
          <select
            id="resource-status"
            value={resource.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className={selectClass}
          >
            <option value="NOT_STARTED">Not Started</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DONE">Done</option>
          </select>
        </div>
        {resource.type !== "VIDEO" && (
          <div className="mt-4">
            <SummarizeButton resourceId={id} />
          </div>
        )}
      </div>

      {error && <p role="alert" className={`${bannerError} mt-4`}>{error}</p>}
      {resource.type === "VIDEO" && (
        <p className={`${bannerNotice} mt-4`}>AI answers aren&apos;t available for videos yet.</p>
      )}

      {/* notes for this resource */}
      <div className="mt-4 rounded-xl border border-line bg-surface p-4 shadow-card sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Notes for this resource ({notes.length})</h2>
          {!showNoteForm && (
            <button onClick={() => setShowNoteForm(true)} className={secondaryBtn}>+ New note</button>
          )}
        </div>

        {showNoteForm && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateNote();
            }}
            className="mt-3 flex flex-col gap-2 sm:flex-row"
          >
            <input
              autoFocus
              aria-label="Note title"
              placeholder="Note title"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              className={inputClass}
            />
            <div className="flex gap-2">
              <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Creating..." : "Create"}</button>
              <button
                type="button"
                onClick={() => { setShowNoteForm(false); setNoteTitle(""); setError(""); }}
                disabled={busy}
                className={secondaryBtn}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
          {notesFailed && <p role="alert" className={bannerError}>Could not load the notes.</p>}
          {!notesFailed && notes.length === 0 && (
            <p className="text-sm text-muted">No notes yet. Write your thoughts about this resource here.</p>
          )}
          {notes.map((note) => (
            <div key={note.id} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2">
              <p className="min-w-0 truncate text-sm font-semibold">{note.title}</p>
              <button onClick={() => router.push(`/notes/${note.id}`)} className={secondaryBtn}>Open</button>
            </div>
          ))}
        </div>
      </div>

      {/* the resource itself */}
      <div className="mt-4">
        {resource.type === "PDF" && signedUrl && (
          <>
            <p className="mb-2 flex justify-end">
              <a
                href={signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`${secondaryBtn} inline-flex items-center`}
              >
                Open in a new tab
              </a>
            </p>
            <iframe
              src={signedUrl}
              title={resource.title}
              className="h-[70vh] min-h-[24rem] w-full rounded-xl border border-line bg-surface"
            />
          </>
        )}
        {resource.type === "PDF" && !signedUrl && <p role="alert" className={bannerError}>Could not load the PDF.</p>}

        {resource.type === "VIDEO" &&
          (embedUrl ? (
            <iframe
              src={embedUrl}
              title={resource.title}
              allowFullScreen
              className="aspect-video w-full rounded-xl border border-line bg-surface"
            />
          ) : (
            <p className={bannerNotice}>This link can&apos;t be played here.</p>
          ))}
        {resource.type === "VIDEO" && linkIsValid && (
          <p className="mt-3">
            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${secondaryBtn} inline-flex items-center`}
            >
              Open video in a new tab
            </a>
          </p>
        )}

        {resource.type === "ARTICLE" && (
          <div className="rounded-xl border border-line bg-surface p-4 shadow-card sm:p-6">
            <p className="text-sm text-muted">Most websites don&apos;t allow being shown inside another page.</p>
            {linkIsValid ? (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`${primaryBtn} mt-3 inline-flex items-center`}
              >
                Open article in a new tab
              </a>
            ) : (
              <p role="alert" className={`${bannerError} mt-3`}>This link is not valid.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );

  // videos have no AI panel, so no split
  if (resource.type === "VIDEO") return mainContent;

  return (
    <SplitLayout
      mainLabel="Resource"
      main={mainContent}
      renderSide={(onClose) => (
        <AskAIPanel
          workspaceId={resource.workspaceId}
          workspaceName={workspaceName || "this workspace"}
          resourceId={id}
          onClose={onClose}
          suggestions={[
            "What are the key concepts?",
            "Explain the main idea in simple words",
          ]}
        />
      )}
    />
  );
}