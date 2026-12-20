"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import NotesTab from "@/components/NotesTab";
import AskAIPanel from "@/components/AskAIPanel";
import SummarizeButton from "@/components/SummarizeButton";
import Skeleton from "@/components/Skeleton";
import LogoutButton from "@/components/LogoutButton";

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
  _count?: { chunks: number };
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
  const [error, setError] = useState("");            // red message
  const [notice, setNotice] = useState("");          // amber message (saved, but a warning)
  const [loadFailed, setLoadFailed] = useState(false);
  const [resourcesLoading, setResourcesLoading] = useState(true);
  const [resourcesFailed, setResourcesFailed] = useState(false);
  const searchParams = useSearchParams();
    const highlightId = searchParams.get("highlight");
  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") || "resources",
  );
   const loadWorkspace = async () => {
    setLoadFailed(false);
    try {
      const response = await fetch(`/api/workspaces/${id}`);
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
      setWorkspace(await response.json());
    } catch {
      setLoadFailed(true);
    }
  };

  const loadResources = async () => {
    setResourcesLoading(true);
    setResourcesFailed(false);
    try {
      const response = await fetch(`/api/workspaces/${id}/resources`);
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setResourcesFailed(true);
        return;
      }
      const data = await response.json();
      setResources(data.getResources);
    } catch {
      setResourcesFailed(true);
    } finally {
      setResourcesLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
    loadResources();
  }, [id]);

  if (notFound) return <p>Workspace not found</p>;
  if (loadFailed) {
    return (
      <div>
        <p>Could not load this workspace.</p>
        <button onClick={loadWorkspace}>Try again</button>
      </div>
    );
  }
  if (!workspace) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const resetForm = () => {
    setTitle("");
    setType("ARTICLE");
    setUrl("");
    setFile(null);
    setShowForm(false);
    setError("");
  };

  const handleCreate = async () => {
    if (submitting) return;
    setError("");
    setNotice("");
    if (!title.trim()) {
      setError("Enter a title");
      return;
    }
    if (type === "PDF" && !file) {
      setError("Choose a PDF file");
      return;
    }
    if (type !== "PDF") {
      if (!url.trim()) {
        setError("Enter a link");
        return;
      }
      if (!/^https?:\/\//i.test(url.trim())) {
        setError("Link must start with http:// or https://");
        return;
      }
    }
    setSubmitting(true);
    try {
      let response: Response;
      if (type === "PDF" && file) {
        const formData = new FormData();
        formData.append("title", title);
        formData.append("file", file);
        response = await fetch(`/api/workspaces/${id}/resources`, {
          method: "POST",
          body: formData,
        });
      } else {
        response = await fetch(`/api/workspaces/${id}/resources`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, type, url }),
        });
      }
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.newResource) {
        setError(data?.message || "Could not add the resource");
        return;
      }
      setResources((prev) => [...prev, data.newResource]);
      resetForm();
      if (data.indexing === "no_text") {
        setNotice("Saved, but no readable text was found (for example a scanned PDF, or a page that needs JavaScript). The AI cannot answer from it.");
      } else if (data.indexing === "failed") {
        setNotice("Saved, but reading its text failed, so the AI cannot answer from it yet.");
      }
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (resourceId: string, newStatus: string) => {
    setError("");
    try {
      const response = await fetch(`/api/resources/${resourceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.message || "Could not change the status");
        return;
      }
      const data = await response.json();
      setResources((prev) => prev.map((r) => (r.id === resourceId ? { ...r, ...data.updateResource } : r)));
    } catch {
      setError("Network problem. Check your connection and try again.");
    }
  };

  const handleDelete = async (resourceId: string) => {
    if (!window.confirm("Delete this resource? This cannot be undone.")) {
      return;
    }
    setError("");
    try {
      const response = await fetch(`/api/resources/${resourceId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.message || "Could not delete the resource");
        return;
      }
      setResources((prev) => prev.filter((r) => r.id !== resourceId));
    } catch {
      setError("Network problem. Check your connection and try again.");
    }
  };

  const startEdit = (r: Resource) => {
    setEditingId(r.id);
    setEditTitle(r.title);
  };

  const handleEdit = async (resourceId: string) => {
    if (!editTitle.trim()) {
      setError("Title cannot be empty");
      return;
    }
    setError("");
    try {
      const response = await fetch(`/api/resources/${resourceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editTitle }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.message || "Could not save the title");
        return;
      }
      const data = await response.json();
      setResources((prev) => prev.map((r) => (r.id === resourceId ? data.updateResource : r)));
      setEditingId(null);
    } catch {
      setError("Network problem. Check your connection and try again.");
    }
  };
   const handleOpen = (r: Resource) => {
    router.push(`/resources/${r.id}`);
  };

  return (
    <div>
      <button onClick={() => router.push("/dashboard")}>← Back</button>
      <LogoutButton />
      <h1>{workspace.name}</h1>
      <p>{workspace.description}</p>
      <div className="flex gap-6 items-start">
       <div className="w-1/3 sticky top-4">
        <button onClick={() => setActiveTab("resources")}>Resources</button>
        <button onClick={() => setActiveTab("notes")}>Notes</button>

        {activeTab === "resources" && (
          <>
            <h2>Resources</h2>
            {error && <p className="text-red-600">{error}</p>}
            {notice && <p className="text-amber-700">{notice}</p>}
            {resourcesLoading && (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            )}
            {!resourcesLoading && resourcesFailed && (
              <div>
                <p>Could not load the resources.</p>
                <button onClick={loadResources}>Try again</button>
              </div>
            )}
            {!resourcesLoading && !resourcesFailed && resources.length === 0 && (
              <p>No resources yet. Add your first one with the button below.</p>
            )}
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
                {r.type !== "VIDEO" && r._count && (
                  <p className="text-sm">
                    {r._count.chunks > 0
                      ? "Searchable by AI"
                      : "Not searchable by AI (no readable text found)"}
                  </p>
                )}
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
                <button onClick={resetForm} disabled={submitting}>Cancel</button>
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
