"use client"
import {useRouter} from "next/navigation";
import {useState,useEffect} from "react";
import Skeleton from "@/components/Skeleton";
import ConfirmDialog from "@/components/ConfirmDialog";
import CreateWorkspaceDialog from "@/components/CreateWorkspaceDialog";
import {useToast} from "@/components/ToastProvider";

import {useDocumentTitle} from "@/components/useDocumentTitle";
import {inputClass,primaryBtn,secondaryBtn,softBtn,iconBtn,iconBtnDanger,cardClass,bannerError} from "@/components/ui";


type Checkpoint={
  lastItemType:"RESOURCE"|"NOTE";
  updatedAt:string;
  lastResourceId:string|null;
  lastNoteId:string|null;
  lastResource:{title:string}|null;
  lastNote:{title:string}|null;
}
type Workspace={
  id:string;
  name:string;
  description:string|null;
  createdAt: string;
  checkpoint?:Checkpoint|null;
  _count?:{resources:number;notes:number};
}

const plural=(n:number,word:string)=>`${n} ${word}${n===1?"":"s"}`;
// tells the sidebar to reload its workspace list
const announceChange=()=>window.dispatchEvent(new Event("workspaces-changed"));

export default function Dashboard() {

  const router=useRouter();
  const toast=useToast();
  useDocumentTitle("Dashboard");
  const [workspace,setWorkspace]=useState<Workspace []>([]);
  const [createOpen,setCreateOpen]=useState(false);   // the shared "new workspace" dialog
  const [editingId,setEditingId]=useState<string | null>(null);
  const[editName,setEditName]=useState("");
  const [editDescription,setEditDescription]=useState("");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");              // message shown to the user
  const [loadFailed,setLoadFailed]=useState(false);
  const [busy,setBusy]=useState(false);             // true while a save is running
  const [userName,setUserName]=useState("");
  const [deleteTarget,setDeleteTarget]=useState<Workspace|null>(null);
  const [deleting,setDeleting]=useState(false);

  const startEdit=(ws:Workspace)=>{
    setEditingId(ws.id);
    setEditName(ws.name);
    setEditDescription(ws.description ?? "");

  }


  const loadWorkspaces=async()=>{
    setLoading(true);
    setLoadFailed(false);
    try{
      const response= await fetch ("/api/workspaces");
      if(response.status===401){
        router.push("/login");
        return;
      }
      if(!response.ok){
        setLoadFailed(true);
        return;
      }
      const data= await response.json();
      setWorkspace(data.workspace);
    }catch{
      setLoadFailed(true);
    }finally{
      setLoading(false);
    }
  };

  useEffect(()=>{
    loadWorkspaces();
  },[])

  // first name for "Welcome back"; if this fails the heading simply has no name
  useEffect(()=>{
    let cancelled=false;
    fetch("/api/me")
      .then((r)=>(r.ok ? r.json() : null))
      .then((d)=>{ if(!cancelled && d?.name) setUserName(d.name); })
      .catch(()=>{});
    return ()=>{ cancelled=true; };
  },[])

 const handleEdit=async(id:string)=>{
  if(busy) return;
  setError("");
  setBusy(true);
  try{
    const response= await fetch(`/api/workspaces/${id}`,{
      method : "PUT",
      headers : {"Content-Type":"application/json"},
      body:JSON.stringify({name : editName,description:editDescription}),
    });
    if(response.status===401){
      router.push("/login");
      return;
    }
    const data=await response.json().catch(()=>null);
    if(!response.ok || !data){
      setError(data?.message || "Could not save the changes");
      return;
    }
    // keep the checkpoint: the server's answer does not include it
    setWorkspace(workspace.map((ws)=>(ws.id === id ? {...ws,...data} : ws)));
    setEditingId(null);
    announceChange();
    toast.success("Workspace updated");
  }catch{
    setError("Network problem. Check your connection and try again.");
  }finally{
    setBusy(false);
  }
 }

 // the "are you sure?" question is the ConfirmDialog below; this runs after the user says yes
 const handleDelete=async (id:string)=>{
  setError("");
  try{
    const response=await fetch(`/api/workspaces/${id}`,{method: "DELETE"});
    if(response.status===401){
      router.push("/login");
      return;
    }
    if(!response.ok){
      const data=await response.json().catch(()=>null);
      setError(data?.message || "Could not delete the workspace");
      return;
    }
    setWorkspace(workspace.filter((ws)=> ws.id !==id));
    announceChange();
    toast.success("Workspace deleted");
  }catch{
    setError("Network problem. Check your connection and try again.");
  }
 }

 const confirmDelete=async()=>{
  if(!deleteTarget || deleting) return;
  setDeleting(true);
  await handleDelete(deleteTarget.id);
  setDeleting(false);
  setDeleteTarget(null);
 }


  // newest bookmark across all workspaces
  const latest=workspace
    .filter((ws)=>ws.checkpoint)
    .sort((a,b)=>b.checkpoint!.updatedAt.localeCompare(a.checkpoint!.updatedAt))[0];
  const cp=latest?.checkpoint;

  // what the card says, and where Continue goes
  let lastText="";
  let link=latest ? `/workspaces/${latest.id}` : "";
  if(cp?.lastItemType==="NOTE" && cp.lastNoteId){
    lastText=`Last edited: ${cp.lastNote?.title}`;
    link=`/notes/${cp.lastNoteId}`;
  }else if(cp?.lastItemType==="RESOURCE" && cp.lastResourceId){
    lastText=`Last opened: ${cp.lastResource?.title}`;
    link=`/resources/${cp.lastResourceId}`;
  }

   // a new user has no workspaces yet
  const isNew = !loading && !error && workspace.length === 0;

  return(
    <div className="mx-auto max-w-5xl space-y-8">

      <header>
        <h1 className="font-display text-2xl font-extrabold text-accent sm:text-3xl">
          {isNew ? "Welcome to Cognify" : loading ? "Welcome" : "Welcome back"}{userName && <>, <span>{userName}</span></>}
        </h1>
        <p className="mt-1 text-base text-muted">
          {isNew ? "Small steps every day turn into real knowledge." : loading ? "\u00a0" : "Pick up where you left off."}
        </p>
      </header>

      {error && <p role="alert" className={bannerError}>{error}</p>}

      {!loading && latest && (
        <section className={`${cardClass} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:p-6`}>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-violet">Continue learning</h2>
            <h3 className="mt-1 truncate font-display text-xl font-bold">{latest.name}</h3>
            <p className="truncate text-sm text-muted">{lastText}</p>
          </div>
          <button onClick={()=>router.push(link)} className={primaryBtn}>Continue</button>
        </section>
      )}
      {!loading && !latest && workspace.length>0 && (
        <p className="text-sm text-muted">Open a resource or edit a note to see it here.</p>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">Your workspaces</h2>
          <button onClick={()=>setCreateOpen(true)} className={softBtn}>+ New workspace</button>
        </div>

        {loading && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        )}

        {!loading && loadFailed && (
          <div className="flex flex-col gap-3 rounded-lg border border-danger-line bg-danger-bg p-4 text-danger-ink sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">Could not load your workspaces.</p>
            <button onClick={loadWorkspaces} className={secondaryBtn}>Try again</button>
          </div>
        )}

        {!loading && !loadFailed && workspace.length===0 && (
          <div className="rounded-lg border border-dashed border-line-strong bg-surface p-8 text-center">
            <p className="text-base font-semibold">Create your first Workspace to get started.</p>
            <p className="mt-1 text-sm text-muted">A workspace holds the PDFs, links and notes for one topic.</p>
            <button onClick={()=>setCreateOpen(true)} className={`${primaryBtn} mt-4`}>+ New workspace</button>
          </div>
        )}

        {workspace.length>0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {workspace.map((ws) => (
              <div
                key={ws.id}
                className={`${cardClass} flex flex-col transition-colors duration-150 hover:border-line-strong`}
              >
                {editingId === ws.id ? (
                  <form
                    noValidate
                    onSubmit={(e)=>{ e.preventDefault(); handleEdit(ws.id); }}
                    className="flex flex-col gap-3"
                  >
                    <input aria-label="Workspace name" autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} className={inputClass} />
                    <input aria-label="Workspace description" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} className={inputClass} />
                    <div className="flex gap-2">
                      <button type="submit" disabled={busy} className={`${primaryBtn} flex-1`}>Save</button>
                      <button type="button" onClick={() => setEditingId(null)} className={secondaryBtn}>Cancel</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
                          <path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        </svg>
                      </div>
                      <h3 className="min-w-0 truncate font-display text-lg font-bold">{ws.name}</h3>
                    </div>
                    <p className="mt-3 line-clamp-2 min-h-10 text-sm text-muted">{ws.description}</p>
                    <p className="mt-2 text-sm text-muted">
                      {plural(ws._count?.resources ?? 0,"resource")} · {plural(ws._count?.notes ?? 0,"note")}
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                      <button onClick={() => router.push(`/workspaces/${ws.id}`)} className={softBtn}>Open</button>
                      <div className="flex">
                        <button onClick={() => startEdit(ws)} aria-label={`Edit ${ws.name}`} className={iconBtn}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M4 20h4L19 9l-4-4L4 16z" />
                          </svg>
                        </button>
                        <button onClick={() => setDeleteTarget(ws)} aria-label={`Delete ${ws.name}`} className={iconBtnDanger}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <CreateWorkspaceDialog open={createOpen} onClose={()=>setCreateOpen(false)} />

      <ConfirmDialog
        open={deleteTarget!==null}
        title="Delete this workspace?"
        message={`"${deleteTarget?.name ?? ""}" and everything in it (resources, notes and AI chats) will be deleted. This cannot be undone.`}
        confirmLabel="Delete workspace"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={()=>setDeleteTarget(null)}
      />

    </div>
  )
}
