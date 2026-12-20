"use client"
import {useRouter} from "next/navigation";
import {useState,useEffect} from "react";
import Skeleton from "@/components/Skeleton";
import ConfirmDialog from "@/components/ConfirmDialog";
import {useToast} from "@/components/ToastProvider";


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

const inputClass="min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-muted";
const primaryBtn="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60";
const secondaryBtn="min-h-11 rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-sidebar disabled:opacity-60";
const dangerBtn="min-h-11 rounded-lg px-3 text-sm font-semibold text-danger-ink transition-colors duration-150 hover:bg-danger-bg";

const plural=(n:number,word:string)=>`${n} ${word}${n===1?"":"s"}`;
// tells the sidebar to reload its workspace list
const announceChange=()=>window.dispatchEvent(new Event("workspaces-changed"));

export default function Dashboard() {

  const router=useRouter();
  const toast=useToast();
  const [workspace,setWorkspace]=useState<Workspace []>([]);
  const [showForm,setShowForm]=useState(false);
  const [name,setName]=useState("");
  const [description,setDescription]=useState("");
  const [editingId,setEditingId]=useState<string | null>(null);
  const[editName,setEditName]=useState("");
  const [editDescription,setEditDescription]=useState("");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");              // message shown to the user
  const [loadFailed,setLoadFailed]=useState(false);
  const [busy,setBusy]=useState(false);             // true while create or save is running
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


 const handleCreate=async()=>{
  if(busy) return;
  setError("");
  setBusy(true);
  try{
    const response=await fetch("/api/workspaces",{
      method : "POST",
      headers : {"Content-Type": "application/json"},
      body : JSON.stringify({name,description})
    });
    if(response.status===401){
      router.push("/login");
      return;
    }
    const data=await response.json().catch(()=>null);
    if(!response.ok || !data?.workspace){
      setError(data?.message || "Could not create the workspace");
      return;
    }
    setWorkspace([...workspace,data.workspace]);
    setName("");
    setDescription("");
    setShowForm(false);
    announceChange();
    toast.success("Workspace created");
  }catch{
    setError("Network problem. Check your connection and try again.");
  }finally{
    setBusy(false);
  }
 }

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

 // the "are you sure?" question is now the ConfirmDialog below; this runs after the user says yes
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

  return(
    <div className="space-y-6">

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back{userName && <>, <span className="capitalize">{userName}</span></>}
          </h1>
          <p className="mt-1 text-base text-muted">Pick up where you left off.</p>
        </div>
        <button onClick={()=>{setShowForm(true)}} className={primaryBtn}>+ New workspace</button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger-ink">
          {error}
        </p>
      )}

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        </div>
      )}

      {!loading && loadFailed && (
        <div className="flex flex-col gap-3 rounded-xl border border-danger-line bg-danger-bg p-4 text-danger-ink sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">Could not load your workspaces.</p>
          <button onClick={loadWorkspaces} className={secondaryBtn}>Try again</button>
        </div>
      )}

      {!loading && latest && (
        <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-accent-ink">Continue learning</h2>
            <h3 className="mt-1 truncate text-lg font-semibold">{latest.name}</h3>
            <p className="text-sm text-muted">{lastText}</p>
          </div>
          <button onClick={()=>router.push(link)} className={primaryBtn}>Continue</button>
        </section>
      )}
      {!loading && !latest && workspace.length>0 && (
        <p className="text-sm text-muted">Open a resource or edit a note to see it here.</p>
      )}

      {showForm && (
        <form
          noValidate
          onSubmit={(e)=>{ e.preventDefault(); handleCreate(); }}
          className="space-y-4 rounded-xl border border-line bg-surface p-5 shadow-card"
        >
          <h2 className="text-lg font-semibold">New workspace</h2>
          <div>
            <label htmlFor="ws-name" className="mb-1 block text-sm font-medium">Name</label>
            <input id="ws-name" autoFocus value={name} onChange={(e)=> setName(e.target.value)} placeholder="For example: React + TS" className={inputClass} />
          </div>
          <div>
            <label htmlFor="ws-desc" className="mb-1 block text-sm font-medium">Description (optional)</label>
            <input id="ws-desc" value={description} onChange={(e)=>setDescription(e.target.value)} placeholder="What are you learning here?" className={inputClass} />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={()=>{setShowForm(false); setName(""); setDescription(""); setError("");}}
              className={secondaryBtn}
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Creating..." : "Create"}</button>
          </div>
        </form>
      )}

      {!loading && !loadFailed && workspace.length===0 && (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center">
          <p className="text-base font-semibold">Create your first Workspace to get started.</p>
          <p className="mt-1 text-sm text-muted">A workspace holds the PDFs, links and notes for one topic.</p>
          <button onClick={()=>{setShowForm(true)}} className={`${primaryBtn} mt-4`}>+ New workspace</button>
        </div>
      )}

      {workspace.length>0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {workspace.map((ws) => (
            <div
              key={ws.id}
              className="flex flex-col rounded-xl border border-line bg-surface p-5 shadow-card transition duration-150 hover:-translate-y-0.5 hover:shadow-card-hover"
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
                  <h3 className="truncate text-lg font-semibold">{ws.name}</h3>
                  <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted">{ws.description}</p>
                  <p className="mt-3 text-sm text-muted">
                    {plural(ws._count?.resources ?? 0,"resource")} · {plural(ws._count?.notes ?? 0,"note")}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => router.push(`/workspaces/${ws.id}`)} className={`${secondaryBtn} flex-1`}>Open</button>
                    <button onClick={() => startEdit(ws)} className={secondaryBtn}>Edit</button>
                    <button onClick={() => setDeleteTarget(ws)} className={dangerBtn}>Delete</button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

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