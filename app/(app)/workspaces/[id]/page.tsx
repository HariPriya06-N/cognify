"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import NotesTab from "@/components/NotesTab";
import AskAIPanel from "@/components/AskAIPanel";
import SummarizeButton from "@/components/SummarizeButton";
import Skeleton from "@/components/Skeleton";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastProvider";
import {
  inputClass,
  selectClass,
  primaryBtn,
  secondaryBtn,
  dangerBtn,
  bannerError,
  bannerNotice,
} from "@/components/ui";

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

const typeLabel: Record<string, string> = {
  PDF: "PDF",
  VIDEO: "Video",
  ARTICLE: "Article",
};

const tabClass = (on: boolean) =>
  `min-h-11 flex-1 rounded-lg px-4 text-sm font-semibold transition-colors duration-150 lg:flex-none lg:px-6 ${
    on ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink"
  }`;

export default function WorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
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
  const [deleteTarget, setDeleteTarget] = useState<Resource | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showAskMobile, setShowAskMobile] = useState(false); // phones: show the AI panel instead of the tabs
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

  if (notFound) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-line bg-surface p-8 text-center shadow-card">
        <p className="text-lg font-semibold">Workspace not found</p>
        <p className="mt-1 text-sm text-muted">It may have been deleted.</p>
        <button onClick={() => router.push("/dashboard")} className={`${primaryBtn} mt-4`}>
          Back to dashboard
        </button>
      </div>
    );
  }
  if (loadFailed) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-danger-line bg-danger-bg p-4 text-danger-ink sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">Could not load this workspace.</p>
        <button onClick={loadWorkspace} className={secondaryBtn}>Try again</button>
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
      toast.success("Resource added");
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

  // the "are you sure?" question is the ConfirmDialog below; this runs after the user says yes
  const handleDelete = async (resourceId: string) => {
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
      toast.success("Resource deleted");
    } catch {
      setError("Network problem. Check your connection and try again.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    await handleDelete(deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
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
      toast.success("Title saved");
    } catch {
      setError("Network problem. Check your connection and try again.");
    }
  };
  const handleOpen = (r: Resource) => {
    router.push(`/resources/${r.id}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <button
          onClick={() => router.push("/dashboard")}
          className="min-h-11 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink"
        >
          ← Back
        </button>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{workspace.name}</h1>
        {workspace.description && (
          <p className="mt-1 text-base text-muted">{workspace.description}</p>
        )}
      </div>

      <div role="tablist" className="flex w-full gap-1 rounded-xl border border-line bg-sidebar p-1 lg:w-fit">
        <button
          role="tab"
          aria-selected={activeTab === "resources" && !showAskMobile}
          onClick={() => { setActiveTab("resources"); setShowAskMobile(false); }}
          className={tabClass(activeTab === "resources" && !showAskMobile)}
        >
          Resources
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "notes" && !showAskMobile}
          onClick={() => { setActiveTab("notes"); setShowAskMobile(false); }}
          className={tabClass(activeTab === "notes" && !showAskMobile)}
        >
          Notes
        </button>
        <button
          role="tab"
          aria-selected={showAskMobile}
          onClick={() => setShowAskMobile(true)}
          className={`${tabClass(showAskMobile)} lg:hidden`}
        >
          Ask AI
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] lg:items-start">
        <div className={`min-w-0 space-y-4 ${showAskMobile ? "hidden lg:block" : ""}`}>
          {activeTab === "resources" && (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Resources</h2>
                <button onClick={() => setShowForm(true)} className={primaryBtn}>+ Add a Resource</button>
              </div>
              {error && <p role="alert" className={bannerError}>{error}</p>}
              {notice && <p role="status" className={bannerNotice}>{notice}</p>}

              {showForm && (
                <form
                  noValidate
                  onSubmit={(e) => { e.preventDefault(); handleCreate(); }}
                  className="space-y-4 rounded-xl border border-line bg-surface p-5 shadow-card"
                >
                  <h3 className="text-lg font-semibold">Add a resource</h3>
                  <div>
                    <label htmlFor="res-title" className="mb-1 block text-sm font-medium">Title</label>
                    <input
                      id="res-title"
                      autoFocus
                      placeholder="Title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
                    <div>
                      <label htmlFor="res-type" className="mb-1 block text-sm font-medium">Type</label>
                      <select
                        id="res-type"
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                        className={`${selectClass} w-full`}
                      >
                        <option value="ARTICLE">Article</option>
                        <option value="VIDEO">Video</option>
                        <option value="PDF">PDF</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="res-source" className="mb-1 block text-sm font-medium">
                        {type === "PDF" ? "PDF file" : "Link"}
                      </label>
                      {type === "PDF" ? (
                        <input
                          id="res-source"
                          key="pdf-file"
                          type="file"
                          accept="application/pdf"
                          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                          className="block w-full text-sm text-muted file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-lg file:border-0 file:bg-accent-soft file:px-4 file:text-sm file:font-semibold file:text-accent-ink"
                        />
                      ) : (
                        <input
                          id="res-source"
                          key="link-url"
                          placeholder="Link"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          className={inputClass}
                        />
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button type="button" onClick={resetForm} disabled={submitting} className={secondaryBtn}>Cancel</button>
                    <button type="submit" disabled={submitting} className={primaryBtn}>
                      {submitting ? "Creating..." : "Create"}
                    </button>
                  </div>
                </form>
              )}

              {resourcesLoading && (
                <div className="space-y-3">
                  <Skeleton className="h-28 w-full" />
                  <Skeleton className="h-28 w-full" />
                </div>
              )}
              {!resourcesLoading && resourcesFailed && (
                <div className="flex flex-col gap-3 rounded-xl border border-danger-line bg-danger-bg p-4 text-danger-ink sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm">Could not load the resources.</p>
                  <button onClick={loadResources} className={secondaryBtn}>Try again</button>
                </div>
              )}
              {!resourcesLoading && !resourcesFailed && resources.length === 0 && (
                <div className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center">
                  <p className="text-base font-semibold">No resources yet.</p>
                  <p className="mt-1 text-sm text-muted">Add your first PDF, article or video with the + Add a Resource button.</p>
                </div>
              )}

              <div className="space-y-3">
                {resources.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-xl border bg-surface p-4 shadow-card ${
                      r.id === highlightId ? "border-accent ring-2 ring-accent" : "border-line"
                    }`}
                  >
                    {editingId === r.id ? (
                      <form
                        noValidate
                        onSubmit={(e) => { e.preventDefault(); handleEdit(r.id); }}
                        className="flex flex-col gap-2 sm:flex-row"
                      >
                        <input
                          autoFocus
                          aria-label="Resource title"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className={inputClass}
                        />
                        <div className="flex gap-2">
                          <button type="submit" className={`${primaryBtn} flex-1`}>Save</button>
                          <button type="button" onClick={() => setEditingId(null)} className={secondaryBtn}>Cancel</button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 shrink-0 rounded-md bg-accent-soft px-2 py-0.5 text-sm font-semibold text-accent-ink">
                          {typeLabel[r.type] ?? r.type}
                        </span>
                        <p className="min-w-0 flex-1 break-words text-base font-semibold">{r.title}</p>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {editingId !== r.id && (
                        <>
                          <button onClick={() => handleOpen(r)} className={secondaryBtn}>Open</button>
                          <button onClick={() => startEdit(r)} className={secondaryBtn}>Edit</button>
                        </>
                      )}
                      <select
                        aria-label="Status"
                        value={r.status}
                        onChange={(e) => handleStatusChange(r.id, e.target.value)}
                        className={selectClass}
                      >
                        <option value="NOT_STARTED">Not Started</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="DONE">Done</option>
                      </select>
                      <button onClick={() => setDeleteTarget(r)} className={`${dangerBtn} ml-auto`}>Delete</button>
                    </div>

                    {r.type !== "VIDEO" && (
                      <div className="mt-3 space-y-2 border-t border-line pt-3">
                        {r._count && (
                          <p
                            className={`text-sm font-medium ${
                              r._count.chunks > 0 ? "text-ok-ink" : "text-warn-ink"
                            }`}
                          >
                            {r._count.chunks > 0
                              ? "Searchable by AI"
                              : "Not searchable by AI (no readable text found)"}
                          </p>
                        )}
                        <SummarizeButton resourceId={r.id} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === "notes" && <NotesTab workspaceId={id}></NotesTab>}
        </div>

        <div className={`min-w-0 lg:sticky lg:top-20 ${showAskMobile ? "" : "hidden lg:block"}`}>
          <AskAIPanel workspaceId={id} workspaceName={workspace.name} />
        </div>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this resource?"
        message={`"${deleteTarget?.title ?? ""}" and its searchable text will be deleted. This cannot be undone.`}
        confirmLabel="Delete resource"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}