
"use client";
import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useState,useEffect } from "react";
import Skeleton from "@/components/Skeleton";

type Notes={
    id:string;
    title:string;
    content:string;
    resourceId:string | null;
    resource:{title:string}|null;
}


export default function NotesTab({workspaceId}:{workspaceId:string}){


    const [notes,setNotes]=useState<Notes[]>([]);
    const router=useRouter();
    const [title,setTitle]=useState("");
    const [showForm,setShowForm]=useState(false);
    const [loading,setLoading]=useState(true);
    const [loadFailed,setLoadFailed]=useState(false);
    const [error,setError]=useState("");
    const [busy,setBusy]=useState(false);
    
     const loadNotes=async()=>{
        setLoading(true);
        setLoadFailed(false);
        try{
            const response=await fetch(`/api/workspaces/${workspaceId}/notes`);
            if(response.status===401){
                router.push("/login");
                return;
            }
            if(!response.ok){
                setLoadFailed(true);
                return;
            }
            const data=await response.json();
            setNotes(data.getNotes);
        }catch{
            setLoadFailed(true);
        }finally{
            setLoading(false);
        }
    };

    useEffect(()=>{
        loadNotes();
    },[workspaceId])

        const handleCreate=async()=>{
        if(busy) return;
        setError("");
        if(!title.trim()){
            setError("Enter a title");
            return;
        }
        setBusy(true);
        try{
            const response=await fetch(`/api/workspaces/${workspaceId}/notes`,{
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify({title})
            });
            if(response.status===401){
                router.push("/login");
                return;
            }
            const data=await response.json().catch(()=>null);
            if(!response.ok || !data?.newNote){
                setError(data?.message || "Could not create the note");
                return;
            }
            router.push(`/notes/${data.newNote.id}`);
        }catch{
            setError("Network problem. Check your connection and try again.");
        }finally{
            setBusy(false);
        }
    }


    return(
        <>
        <h2>Notes</h2>
        {loading && (
            <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
            </div>
        )}
        {!loading && loadFailed && (
            <div>
                <p>Could not load the notes.</p>
                <button onClick={loadNotes}>Try again</button>
            </div>
        )}
        {!loading && !loadFailed && notes.length===0 && (
            <p>No notes yet. Create your first one with the button below.</p>
        )}
        {notes.map((note)=>(
            <div key={note.id}>
                <p>{note.title}</p>
                <p className="line-clamp-2">{note.content}</p>
                {note.resource && <p>Linked to: {note.resource.title}</p> }
                <button onClick={()=>{router.push(`/notes/${note.id}`)}}>Open Notes</button>
            </div>

        ))}
        <button onClick={()=>setShowForm(true)}>+ New Note</button>
        {showForm && (
            <div>
                <input placeholder="Title" value={title} onChange={(e)=>setTitle(e.target.value)} />
                {error && <p className="text-red-600">{error}</p>}
                <button onClick={handleCreate} disabled={busy}>{busy ? "Creating..." : "Create"}</button>
                <button onClick={()=>{setShowForm(false); setTitle(""); setError("");}} disabled={busy}>Cancel</button>
            </div>
        )}
        </>
    )

}