"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import NotesTab from "@/components/NotesTab";
import AskAIPanel from "@/components/AskAIPanel";
import SummarizeButton from "@/components/SummarizeButton";

type Workspace = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
};

type Resource = {
  id: string;
  title: string;
  url: string;
  type: string;
  status: string;
};
export default function WorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [resources, setResources] = useState<Resource[]>([]);
  const [title, setTitle] = useState("");
  const [type, setType] = useState("ARTICLE");
  const [url, setUrl] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const searchParams = useSearchParams();
    const highlightId = searchParams.get("highlight");
  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") || "resources",
  );
  useEffect(() => {
    const getWorkspace = async () => {
      const response = await fetch(`/api/workspaces/${id}`);
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setNotFound(true);
        return;
      }
      const data = await response.json();
      setWorkspace(data);
    };
    getWorkspace();
  }, [id]);

  useEffect(() => {
    const getResources = async () => {
      const response = await fetch(`/api/workspaces/${id}/resources`);
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      setResources(data.getResources);
    };
    getResources();
  }, [id]);

  if (notFound) return <p>Workspace not found</p>;
  if (!workspace) return <p>Loading ...</p>;

  const handleCreate = async () => {
    if (submitting || !title.trim()) {
      // CHANGED: also stops if already sending
      return;
    }
    if (type === "PDF" && !file) {
      // NEW: checks moved up to the top
      return;
    }
    if (type !== "PDF") {
      // NEW: link checks moved up to the top
      if (!url.trim()) {
        return;
      }
      if (!/^https?:\/\//i.test(url.trim())) {
        alert("Link must start with http:// or https://");
        return;
      }
    }
    setSubmitting(true); // NEW: turn "sending" on
    let resposne: Response;
    if (type === "PDF" && file) {
      // CHANGED: no checks inside anymore
      const formData = new FormData();
      formData.append("title", title);
      formData.append("file", file);
      resposne = await fetch(`/api/workspaces/${id}/resources`, {
        method: "POST",
        body: formData,
      });
    } else {
      resposne = await fetch(`/api/workspaces/${id}/resources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, type, url }),
      });
    }
    setSubmitting(false); // NEW: turn "sending" off
    const data = await resposne.json();
    if (!resposne.ok) {
      return;
    }
    setResources((prev) => [...prev, data.newResource]); // CHANGED: uses prev
    setTitle("");
    setType("ARTICLE");
    setUrl("");
    setFile(null);
    setShowForm(false);
  };

  const handleStatusChange = async (resourceId: string, newStatus: string) => {
    const response = await fetch(`/api/resources/${resourceId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!response.ok) {
      return;
    }
    const data = await response.json();
    setResources(
      resources.map((r) => (r.id === resourceId ? data.updateResource : r)),
    );
  };

  const handleDelete = async (resourceId: string) => {
    if (!window.confirm("Delete this resource? This cannot be undone.")) {
      return;
    }
    const response = await fetch(`/api/resources/${resourceId}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      return;
    }
    setResources(resources.filter((r) => r.id !== resourceId));
  };

  const startEdit = (r: Resource) => {
    setEditingId(r.id);
    setEditTitle(r.title);
  };

  const handleEdit = async (resourceId: string) => {
    if (!editTitle.trim()) {
      return;
    }
    const resposne = await fetch(`/api/resources/${resourceId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle }),
    });
    if (!resposne.ok) {
      return;
    }
    const data = await resposne.json();
    setResources(
      resources.map((r) => (r.id === resourceId ? data.updateResource : r)),
    );
    setEditingId(null);
  };
  const saveCheckpoint = async (resourceId: string) => {
        router.replace(`/workspaces/${id}?tab=resources&highlight=${resourceId}`, { scroll: false });
    try {
      const response = await fetch(`/api/workspaces/${id}/checkpoint`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId }),
      });
      if (!response.ok) {
        console.error("Checkpoint not saved", response.status);
      }
    } catch (error) {
      console.error("Checkpoint not saved", error);
    }
  };

  const handleOpen = async (r: Resource) => {
    if (r.type === "PDF") {
      const response = await fetch(`/api/resources/${r.id}`);
      if (!response.ok) {
        return;
      }
      const data = await response.json();
      if (data.signedUrl) {
        window.open(data.signedUrl, "_blank", "noopener,noreferrer");
        saveCheckpoint(r.id);
      }
      return;
    }
    window.open(r.url, "_blank", "noopener,noreferrer");
    saveCheckpoint(r.id);
  };

  return (
    <div>
      <button onClick={() => router.push("/dashboard")}>← Back</button>
      <h1>{workspace.name}</h1>
      <p>{workspace.description}</p>
      <div className="flex gap-6 items-start">
       <div className="w-1/3 sticky top-4">
        <button onClick={() => setActiveTab("resources")}>Resources</button>
        <button onClick={() => setActiveTab("notes")}>Notes</button>

        {activeTab === "resources" && (
          <>
            <h2>Resources</h2>
            {resources.length === 0 && <p>No resources yet</p>}
            {resources.map((r) => (
              <div
                key={r.id}
                className={
                  r.id === highlightId
                    ? "bg-yellow-100 border-2 border-yellow-500 rounded p-2"
                    : ""
                }
              >
                {editingId === r.id ? (
                  <>
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                    <button onClick={() => handleEdit(r.id)}>Save</button>
                    <button onClick={() => setEditingId(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <p>
                      {r.type}-{r.title}
                    </p>
                    <button onClick={() => handleOpen(r)}>Open</button>
                    <button onClick={() => startEdit(r)}>Edit</button>
                  </>
                )}
                <select
                  value={r.status}
                  onChange={(e) => handleStatusChange(r.id, e.target.value)}
                >
                  <option value="NOT_STARTED">Not Started</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="DONE">Done</option>
                </select>
                <button onClick={() => handleDelete(r.id)}>Delete</button>
                {r.type !== "VIDEO" && <SummarizeButton resourceId={r.id} />}
              </div>
            ))}
            <button onClick={() => setShowForm(true)}>+ Add a Resource</button>
            {showForm && (
              <div>
                <input
                  placeholder="Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                ></input>
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="ARTICLE">Article</option>
                  <option value="VIDEO">Video</option>
                  <option value="PDF">PDF</option>
                </select>
                {type === "PDF" ? (
                  <input
                    key="pdf-file"
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                ) : (
                  <input
                    key="link-url"
                    placeholder="Link"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                )}
                <button onClick={handleCreate} disabled={submitting}>
                  {submitting ? "Creating..." : "Create"}
                </button>
              </div>
            )}
          </>
        )}

        {activeTab === "notes" && <NotesTab workspaceId={id}></NotesTab>}
      </div>
      <div className="w-1/3">
        <AskAIPanel workspaceId={id} workspaceName={workspace.name} />
      </div>
    </div>
    </div>
  );
}
