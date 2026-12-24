"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import NotesTab from "@/components/NotesTab";
import AskAIPanel from "@/components/AskAIPanel";
import SplitLayout from "@/components/SplitLayout";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import Skeleton from "@/components/Skeleton";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastProvider";
import {
  inputClass,
  selectClass,
  primaryBtn,
  secondaryBtn,
  bannerError,
  bannerNotice,
  backBtn,
  softBtn,
  cardClass,
  iconBtn,
  iconBtnDanger,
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
  DOCX: "Word",
  TXT: "Text",
  VIDEO: "Video",
  ARTICLE: "Article",
};

// short label inside the square icon of a file row
const fileTile: Record<string, string> = { PDF: "PDF", DOCX: "DOC", TXT: "TXT" };

const MAX_FILE_BYTES = 4 * 1024 * 1024;

const tabClass = (on: boolean) =>
  `-mb-px inline-flex min-h-11 flex-1 items-center justify-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors duration-150 lg:flex-none ${
    on ? "border-accent text-accent-ink" : "border-transparent text-muted hover:text-ink"
  }`;

export default function WorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  useDocumentTitle(workspace?.name ?? "");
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
  const [notesCount, setNotesCount] = useState<number | null>(null);
  // note count for the header chip (read-only; NotesTab keeps it up to date later)
  useEffect(() => {
    fetch(`/api/workspaces/${id}/notes`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.getNotes) setNotesCount(d.getNotes.length);
      })
      .catch(() => {});
  }, [id]);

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

  // rows whose text is still being read: check every 3 seconds, give up after 60
  const [preparing, setPreparing] = useState<string[]>([]);
  useEffect(() => {
    if (preparing.length === 0) return;
    let tries = 0;
    const timer = setInterval(async () => {
      tries++;
      try {
        const response = await fetch(`/api/workspaces/${id}/resources`);
        if (!response.ok) return;
        const list: Resource[] = (await response.json()).getResources;
        const done = preparing.filter(
          (rid) => tries >= 20 || (list.find((x) => x.id === rid)?._count?.chunks ?? 0) > 0,
        );
        if (done.length === 0) return;
        setResources((prev) =>
          prev.map((r) => (done.includes(r.id) ? { ...r, _count: list.find((x) => x.id === r.id)?._count } : r)),
        );
        setPreparing((p) => p.filter((rid) => !done.includes(rid)));
      } catch {
        // network blip: the next round tries again
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [preparing, id]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-line bg-surface p-8 text-center shadow-card">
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
      <div className="flex flex-col gap-3 rounded-lg border border-danger-line bg-danger-bg p-4 text-danger-ink sm:flex-row sm:items-center sm:justify-between">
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
    if (type === "FILE") {
      if (!file) {
        setError("Choose a file");
        return;
      }
      if (!/\.(pdf|docx|txt)$/i.test(file.name)) {
        setError("Choose a PDF, Word (.docx) or TXT file. Save an old .doc file as .docx first.");
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError("File is too large (max 4 MB)");
        return;
      }
    }
    if (type !== "FILE") {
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
      if (type === "FILE" && file) {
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
      const failed = data.indexing === "no_text" || data.indexing === "failed";
      if (type !== "VIDEO" && !failed) setPreparing((p) => [...p, data.newResource.id]);
      // newest first
      setResources((prev) => [failed ? { ...data.newResource, _count: { chunks: 0 } } : data.newResource, ...prev]);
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
      setResources((prev) => prev.map((r) => (r.id === resourceId ? { ...r, ...data.updateResource } : r)));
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
    <div>
     <SplitLayout
       mobileTabs={false}
       showSideOnMobile={showAskMobile}
       main={
      <div className="min-w-0 space-y-4">
      <div>
        <button onClick={() => router.push("/dashboard")} className={backBtn}>
          ← Dashboard
        </button>
              <div className="mt-2">
          <h1 className="break-words font-display text-2xl font-extrabold text-accent sm:text-3xl">{workspace.name}</h1>
          {workspace.description && (
            <p className="mt-3 text-base text-muted">{workspace.description}</p>
          )}
          {!resourcesLoading && !resourcesFailed && (
            <p className="mt-4 border-t border-line pt-3 text-sm font-medium text-muted">
              {resources.length} {resources.length === 1 ? "resource" : "resources"}
              {notesCount !== null && ` · ${notesCount} ${notesCount === 1 ? "note" : "notes"}`}
            </p>
          )}
        </div>
      </div>

      <div role="tablist" className="flex w-full gap-1 border-b border-line">
        <button
          role="tab"
          aria-selected={activeTab === "resources" && !showAskMobile}
          onClick={() => { setActiveTab("resources"); setShowAskMobile(false); }}
          className={tabClass(activeTab === "resources" && !showAskMobile)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
          </svg>
          Resources
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "notes" && !showAskMobile}
          onClick={() => { setActiveTab("notes"); setShowAskMobile(false); }}
          className={tabClass(activeTab === "notes" && !showAskMobile)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
            <path d="M14 3v5h5M9 13h6M9 17h6" />
          </svg>
          Notes
        </button>
        <button
          role="tab"
          aria-selected={showAskMobile}
          onClick={() => setShowAskMobile(true)}
          className={`${tabClass(showAskMobile)} lg:hidden`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
          </svg>
          Ask AI
        </button>
      </div>

        <div className={`min-w-0 space-y-4 ${showAskMobile ? "hidden lg:block" : ""}`}>
          {activeTab === "resources" && (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold">Resources</h2>
                <button onClick={() => setShowForm(true)} className={primaryBtn}>+ Add a Resource</button>
              </div>
              {error && <p role="alert" className={bannerError}>{error}</p>}
              {notice && <p role="status" className={bannerNotice}>{notice}</p>}

              {showForm && (
                <form
                  noValidate
                  onSubmit={(e) => { e.preventDefault(); handleCreate(); }}
                  className="space-y-4 rounded-lg border border-line bg-surface p-5 shadow-card"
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
                        onChange={(e) => { setType(e.target.value); setFile(null); }}
                        className={`${selectClass} w-full`}
                      >
                        <option value="ARTICLE">Article</option>
                        <option value="VIDEO">Video</option>
                        <option value="FILE">File</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="res-source" className="mb-1 block text-sm font-medium">
                        {type === "FILE" ? "PDF, Word or TXT (max 4 MB)" : "Link"}
                      </label>
                    {type === "FILE" ? (
                                        <input
                          id="res-source"
                          key="file-input"
                          type="file"
                          accept=".pdf,.docx,.txt"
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
                <div className="flex flex-col gap-3 rounded-lg border border-danger-line bg-danger-bg p-4 text-danger-ink sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm">Could not load the resources.</p>
                  <button onClick={loadResources} className={secondaryBtn}>Try again</button>
                </div>
              )}
              {!resourcesLoading && !resourcesFailed && resources.length === 0 && (
                <div className="rounded-lg border border-dashed border-line-strong bg-surface p-8 text-center">
                  <p className="text-base font-semibold">No resources yet.</p>
                  <p className="mt-1 text-sm text-muted">Add your first file, article or video with the + Add a Resource button.</p>
                </div>
              )}

                           <div className="space-y-3">
                {resources.map((r) => (
                  <div
                    key={r.id}
                    className={`${cardClass} flex items-start gap-3 ${r.id === highlightId ? "ring-2 ring-accent" : ""}`}
                  >
                    <div
                      aria-hidden="true"
                      title={typeLabel[r.type] ?? r.type}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent"
                    >
                      {fileTile[r.type] ? (
                        <span className="text-xs font-bold">{fileTile[r.type]}</span>
                      ) : r.type === "VIDEO" ? (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M10 8.5v7l6-3.5Z" />
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
                          <path d="M14 3v5h5M9 13h6M9 17h6" />
                        </svg>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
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
                        <p className="flex min-h-10 items-center break-words text-base font-semibold">{r.title}</p>
                      )}

                      {preparing.includes(r.id) ? (
                        <p role="status" className="text-sm text-muted">Preparing for AI...</p>
                      ) : r.type === "VIDEO" ? (
                        <p className="text-sm text-muted">Not searchable by AI (videos aren&apos;t supported yet)</p>
                      ) : r._count && (
                        r._count.chunks > 0 ? (
                          <p className="text-sm font-medium text-violet">Searchable by AI</p>
                        ) : (
                          <p className="text-sm font-medium text-warn-ink">Not searchable by AI (no readable text found)</p>
                        )
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {editingId !== r.id && (
                          <button onClick={() => handleOpen(r)} className={softBtn}>Open</button>
                        )}
                        <div className="flex items-center gap-1">
                          <span
                            aria-hidden="true"
                            className={`h-2 w-2 rounded-full ${
                              r.status === "DONE" ? "bg-ok-ink" : r.status === "IN_PROGRESS" ? "bg-warn-ink" : "bg-line-strong"
                            }`}
                          />
                          <select
                            aria-label="Status"
                            value={r.status}
                            onChange={(e) => handleStatusChange(r.id, e.target.value)}
                            className="min-h-11 rounded-lg border border-transparent bg-transparent px-1 text-sm text-muted hover:border-line-strong"
                          >
                            <option value="NOT_STARTED">Not Started</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="DONE">Done</option>
                          </select>
                        </div>
                        <div className="ml-auto flex">
                          {editingId !== r.id && (
                            <button onClick={() => startEdit(r)} aria-label={`Edit ${r.title}`} className={iconBtn}>
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M4 20h4L19 9l-4-4L4 16z" />
                              </svg>
                            </button>
                          )}
                          <button onClick={() => setDeleteTarget(r)} aria-label={`Delete ${r.title}`} className={iconBtnDanger}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === "notes" && <NotesTab workspaceId={id} onCountChange={setNotesCount} />}
        </div>
      </div>

       }
       renderSide={(onClose) => (
         <AskAIPanel workspaceId={id} workspaceName={workspace.name} onClose={onClose} />
       )}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this resource?"
        message={`"${deleteTarget?.title ?? ""}" and its searchable text will be deleted. Notes linked to it are kept. This cannot be undone.`}
        confirmLabel="Delete resource"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}