"use client"
import {useRouter} from "next/navigation";
import {useState,useEffect} from "react";
import Skeleton from "@/components/Skeleton";
import LogoutButton from "@/components/LogoutButton";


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
}
export default function Dashboard() {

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


  const router=useRouter();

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
  }catch{
    setError("Network problem. Check your connection and try again.");
  }finally{
    setBusy(false);
  }
 }

 const handleDelete=async (id:string)=>{
  if(!window.confirm("Delete this workspace and everything in it? This cannot be undone.")) return;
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
  }catch{
    setError("Network problem. Check your connection and try again.");
  }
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
    <>

          {error && <p className="text-red-600 mb-2">{error}</p>}
      {loading && (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      )}
      {!loading && loadFailed && (
        <div>
          <p>Could not load your workspaces.</p>
          <button onClick={loadWorkspaces}>Try again</button>
        </div>
      )}
      {!loading && latest && (
        <div className="border rounded p-4 mb-4">
          <h2>Continue learning</h2>
          <h3>{latest.name}</h3>
          <p>{lastText}</p>
          <button onClick={()=>router.push(link)}>Continue</button>
        </div>
      )}
      {!loading && !latest && workspace.length>0 && (
        <p>Open a resource or edit a note to see it here.</p>
      )}
      {!loading && !loadFailed && workspace.length===0 && (
        <p>Create your first Workspace to get started.</p>
      )}

      {workspace.map((ws) => (
  <div key={ws.id}>
    {editingId === ws.id ? (
      <div>
        <input value={editName} onChange={(e) => setEditName(e.target.value)} />
        <input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
        <button onClick={() => handleEdit(ws.id)} disabled={busy}>Save</button>
        <button onClick={() => setEditingId(null)}>Cancel</button>
      </div>
    ) : (
      <div>
        <h3>{ws.name}</h3>
        <p>{ws.description}</p>
        <button onClick={() => router.push(`/workspaces/${ws.id}`)}>Open</button>
        <button onClick={() => startEdit(ws)}>Edit</button>
        <button onClick={() => handleDelete(ws.id)}>Delete</button>
      </div>
    )}
  </div>
))}
      <LogoutButton />
      <button onClick={()=>{setShowForm(true)}}>+ New Workspace</button>
      
     {showForm && (
      <div>
        <input value={name} onChange={(e)=> setName(e.target.value)}></input>
        <input value={description} onChange={(e)=>setDescription(e.target.value)}></input>
        <button onClick={handleCreate} disabled={busy}>{busy ? "Creating..." : "Create"}</button>
        <button onClick={()=>{setShowForm(false); setName(""); setDescription(""); setError("");}}>Cancel</button>
      </div>
     )}


    </>
  )
}