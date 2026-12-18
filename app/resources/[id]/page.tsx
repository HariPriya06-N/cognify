"use client";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import AskAIPanel from "@/components/AskAIPanel";
import SummarizeButton from "@/components/SummarizeButton";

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

  useEffect(() => {
    const getResource = async () => {
      const response = await fetch(`/api/resources/${id}`);
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setNotFound(true);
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
    };
    getResource();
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
      const response = await fetch(`/api/workspaces/${workspaceId}/notes`);
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      setNotes(data.getNotes.filter((n: Note) => n.resourceId === id));
    };
    getNotes();
  }, [resource?.workspaceId, id]);

  const handleStatusChange = async (newStatus: string) => {
    const response = await fetch(`/api/resources/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!response.ok) {
      alert("Could not update status");
      return;
    }
    const data = await response.json();
    setResource(data.updateResource);
  };

  const handleCreateNote = async () => {
    if (!resource || !noteTitle.trim()) {
      return;
    }
    const response = await fetch(
      `/api/workspaces/${resource.workspaceId}/notes`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: noteTitle, resourceId: id }),
      },
    );
    if (!response.ok) {
      alert("Could not create note");
      return;
    }
    const data = await response.json();
    router.push(`/notes/${data.newNote.id}`);
  };

  if (notFound) return <p>Resource not found</p>;
  if (!resource) return <p>Loading ...</p>;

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
          {notes.length === 0 && <p>No notes yet</p>}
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
              <button onClick={handleCreateNote}>Create</button>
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