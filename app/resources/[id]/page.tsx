"use client";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import AskAIPanel from "@/components/AskAIPanel";
import SummarizeButton from "@/components/SummarizeButton";
import Skeleton from "@/components/Skeleton";
import LogoutButton from "@/components/LogoutButton";

type Resource = {
  id: string;
  title: string;
  type: string;
  status: string;
  url: string;
  workspaceId: string;
};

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
      router.push(`/notes/${data.newNote.id}`);
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (notFound) return <p>Resource not found</p>;
  if (loadFailed) {
    return (
      <div>
        <p>Could not load this resource.</p>
        <button onClick={loadResource}>Try again</button>
      </div>
    );
  }
  if (!resource) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={() =>
          router.push(
            `/workspaces/${resource.workspaceId}?tab=resources&highlight=${resource.id}`,
          )
        }
      >
        ← Back
      </button>
      <LogoutButton />
      {error && <p className="text-red-600">{error}</p>}
      <h1>{resource.title}</h1>
      <p>{resource.type}</p>
      <select
        value={resource.status}
        onChange={(e) => handleStatusChange(e.target.value)}
      >
        <option value="NOT_STARTED">Not Started</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="DONE">Done</option>
      </select>
      {resource.type !== "VIDEO" && <SummarizeButton resourceId={id} />}

      <div className="flex gap-6 items-start mt-4">
        <div className="w-1/4">
          <h2>Notes for this resource</h2>
          {notesFailed && <p>Could not load the notes.</p>}
          {!notesFailed && notes.length === 0 && <p>No notes yet</p>}
          {notes.map((note) => (
            <div key={note.id}>
              <p>{note.title}</p>
              <button onClick={() => router.push(`/notes/${note.id}`)}>
                Open
              </button>
            </div>
          ))}
          <button onClick={() => setShowNoteForm(true)}>
            + New Note for this resource
          </button>
          {showNoteForm && (
            <div>
              <input
                placeholder="Title"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
              />
              <button onClick={handleCreateNote} disabled={busy}>{busy ? "Creating..." : "Create"}</button>
              <button onClick={() => { setShowNoteForm(false); setNoteTitle(""); setError(""); }} disabled={busy}>Cancel</button>
            </div>
          )}
        </div>
        <div className="w-1/2">
      {resource.type === "PDF" && signedUrl && (
        <>
          <p>
            <a href={signedUrl} target="_blank" rel="noopener noreferrer">
              Open in a new tab
            </a>
          </p>
          <iframe
            src={signedUrl}
            title={resource.title}
            style={{ width: "100%", height: "80vh" }}
          />
        </>
      )}
      {resource.type === "PDF" && !signedUrl && <p>Could not load the PDF.</p>}
      {resource.type === "VIDEO" &&
        (getYouTubeEmbedUrl(resource.url) ? (
          <iframe
            src={getYouTubeEmbedUrl(resource.url)!}
            title={resource.title}
            allowFullScreen
            style={{ width: "100%", aspectRatio: "16 / 9" }}
          />
        ) : (
          <p>This link can't be played here.</p>
        ))}
      {resource.type === "VIDEO" && /^https?:\/\//i.test(resource.url) && (
        <p>
          <a href={resource.url} target="_blank" rel="noopener noreferrer">
            Open video in a new tab
          </a>
        </p>
      )}
      {resource.type === "ARTICLE" && (
        <div>
          <p>Most websites don't allow being shown inside another page.</p>
          {/^https?:\/\//i.test(resource.url) ? (
            <a href={resource.url} target="_blank" rel="noopener noreferrer">
              Open article in a new tab
            </a>
          ) : (
            <p>This link is not valid.</p>
          )}
        </div>
      )}
        </div>
                <div className="w-1/4">
          {resource.type === "VIDEO" ? (
            <p>AI answers aren't available for videos yet.</p>
          ) : (
            <AskAIPanel
              workspaceId={resource.workspaceId}
              workspaceName={workspaceName || "this workspace"}
              resourceId={id}
              suggestions={[
                
                "What are the key concepts?",
                "Explain the main idea in simple words",
              ]}
            />
          )}
        </div>
      </div>
    </div>
  );
}