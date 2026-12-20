"use client";
import { useRouter } from "next/navigation";
import { useState,useEffect } from "react";
import Skeleton from "@/components/Skeleton";
import { useToast } from "@/components/ToastProvider";
import { inputClass, primaryBtn, secondaryBtn, dangerBtn, bannerError } from "@/components/ui";
import ConfirmDialog from "@/components/ConfirmDialog";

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
    const toast=useToast();
    const [title,setTitle]=useState("");
    const [showForm,setShowForm]=useState(false);
    const [loading,setLoading]=useState(true);
    const [loadFailed,setLoadFailed]=useState(false);
    const [error,setError]=useState("");
    const [busy,setBusy]=useState(false);
    const [deleteTarget,setDeleteTarget]=useState<Notes|null>(null);
    const [deleting,setDeleting]=useState(false);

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

    const handleDelete=async(noteId:string)=>{
        try{
            const response=await fetch(`/api/notes/${noteId}`,{method:"DELETE"});
            if(response.status===401){
                router.push("/login");
                return;
            }
            if(!response.ok){
                const data=await response.json().catch(()=>null);
                toast.error(data?.message || "Could not delete the note");
                return;
            }
            setNotes((prev)=>prev.filter((n)=>n.id!==noteId));
            toast.success("Note deleted");
        }catch{
            toast.error("Network problem. Check your connection and try again.");
        }
    };

    const confirmDelete=async()=>{
        if(!deleteTarget || deleting) return;
        setDeleting(true);
        await handleDelete(deleteTarget.id);
        setDeleting(false);
        setDeleteTarget(null);
    };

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
            toast.success("Note created");
            router.push(`/notes/${data.newNote.id}`);
        }catch{
            setError("Network problem. Check your connection and try again.");
        }finally{
            setBusy(false);
        }
    }


    return(
        <div className="space-y-4">
        <ConfirmDialog
            open={deleteTarget!==null}
            title="Delete this note?"
            message={`"${deleteTarget?.title ?? ""}" and its searchable text will be deleted. This cannot be undone.`}
            confirmLabel="Delete note"
            danger
            busy={deleting}
            onConfirm={confirmDelete}
            onCancel={()=>setDeleteTarget(null)}
        />
        <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Notes</h2>
            <button onClick={()=>setShowForm(true)} className={primaryBtn}>+ New Note</button>
        </div>

        {showForm && (
            <form
                noValidate
                onSubmit={(e)=>{ e.preventDefault(); handleCreate(); }}
                className="space-y-4 rounded-xl border border-line bg-surface p-5 shadow-card"
            >
                <div>
                    <label htmlFor="note-title" className="mb-1 block text-sm font-medium">Note title</label>
                    <input id="note-title" autoFocus placeholder="Title" value={title} onChange={(e)=>setTitle(e.target.value)} className={inputClass} />
                </div>
                {error && <p role="alert" className={bannerError}>{error}</p>}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button type="button" onClick={()=>{setShowForm(false); setTitle(""); setError("");}} disabled={busy} className={secondaryBtn}>Cancel</button>
                    <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Creating..." : "Create"}</button>
                </div>
            </form>
        )}

        {loading && (
            <div className="space-y-3">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
            </div>
        )}
        {!loading && loadFailed && (
            <div className="flex flex-col gap-3 rounded-xl border border-danger-line bg-danger-bg p-4 text-danger-ink sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm">Could not load the notes.</p>
                <button onClick={loadNotes} className={secondaryBtn}>Try again</button>
            </div>
        )}
        {!loading && !loadFailed && notes.length===0 && (
            <div className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center">
                <p className="text-base font-semibold">No notes yet.</p>
                <p className="mt-1 text-sm text-muted">Create your first one with the + New Note button.</p>
            </div>
        )}

        <div className="space-y-3">
            {notes.map((note)=>(
                <div key={note.id} className="rounded-xl border border-line bg-surface p-4 shadow-card">
                    <p className="text-base font-semibold">{note.title}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{note.content}</p>
                    {note.resource && (
                        <p className="mt-2 inline-block rounded-md bg-accent-soft px-2 py-0.5 text-sm text-accent-ink">
                            Linked to: {note.resource.title}
                        </p>
                    )}
                    <div className="mt-3">
                        <div className="flex gap-2">
                            <button onClick={()=>{router.push(`/notes/${note.id}`)}} className={secondaryBtn}>Open note</button>
                            <button onClick={()=>setDeleteTarget(note)} className={dangerBtn}>Delete</button>
                        </div>
                    </div>
                </div>
            ))}
        </div>
        </div>
    )

}