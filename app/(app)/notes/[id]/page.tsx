"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import SummarizeButton from "@/components/SummarizeButton";
import AskAIPanel from "@/components/AskAIPanel";
import SplitLayout from "@/components/SplitLayout";
import Skeleton from "@/components/Skeleton";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastProvider";
import { inputClass, primaryBtn, secondaryBtn, bannerError, iconBtn, iconBtnDanger } from "@/components/ui";

export default function Note(){
    const {id}=useParams<{id:string}>();
    const toast=useToast();
    const [title,setTitle]=useState("");
    useDocumentTitle(title || "Note");
    const [content,setContent]=useState("");
    const router=useRouter();
    const [notFound,setNotFound]=useState(false);
    const [loading,setLoading]=useState(true);
    const [workspaceId,setWorkspaceId]=useState("");
    const [resourceId,setResourceId]=useState("");
    const [resourceTitle,setResourceTitle]=useState("");
    const [dirty,setDirty]=useState(false);
    const [saveStatus,setSaveStatus]=useState("");
    const [resources,setResources]=useState<any[]>([]);
    const [loadFailed,setLoadFailed]=useState(false);
    const [message,setMessage]=useState("");   // red message for Open and Back problems
    const [deleteOpen,setDeleteOpen]=useState(false);
    const [deleting,setDeleting]=useState(false);
    const [leaveDialog,setLeaveDialog]=useState<null|"untitled"|"savefail">(null);
    const [leaving,setLeaving]=useState(false);
    const [editingTitle,setEditingTitle]=useState(false);
    const [draftTitle,setDraftTitle]=useState("");

    const loadNote=async()=>{
        setLoadFailed(false);
        try{
            const response=await fetch(`/api/notes/${id}`);
            if(response.status===401){
                router.push("/login");
                return;
            }
            if(response.status===404){
                setNotFound(true);
                return;
            }
            if(!response.ok){
                setLoadFailed(true);
                return;
            }
            const data=await response.json();
            setTitle(data.getNote.title);
            setContent(data.getNote.content);
            setWorkspaceId(data.getNote.workspaceId);
            setResourceId(data.getNote.resourceId || "");
            setResourceTitle(data.getNote.resource?.title || "");
            setLoading(false);
        }catch{
            setLoadFailed(true);
        }
    };

    useEffect(()=>{
        loadNote();
    },[id])

    useEffect(()=>{
        if(!dirty || !title.trim()){
            return;
        }
        const timer=setTimeout(async()=>{
            setSaveStatus("Saving...");
            try{
                const response=await fetch(`/api/notes/${id}`,{
                    method:"PUT",
                    headers:{"Content-Type":"application/json"},
                    body:JSON.stringify({title,content})
                });
                if(response.ok){
                    setSaveStatus("Saved");
                }else if(response.status===401){
                    setSaveStatus("Session expired. Copy your text, then log in again.");
                }else{
                    const data=await response.json().catch(()=>null);
                    setSaveStatus(`Save failed: ${data?.message || "try again"}`);
                }
            }catch{
                setSaveStatus("Save failed: network problem. Type another letter to try again.");
            }
        },1000);
        return ()=>clearTimeout(timer);
    },[title,content,dirty,id])

    useEffect(()=>{
        if(!dirty || !title.trim()){
            return;
        }
        const timer=setTimeout(()=>{
            fetch(`/api/notes/${id}/ingest`,{method:"POST",keepalive:true});
        },15000);
        return ()=>clearTimeout(timer);
    },[title,content,dirty,id])

    useEffect(()=>{
        if(!workspaceId) return;
        const getResources=async()=>{
            const response=await fetch(`/api/workspaces/${workspaceId}/resources`);
            if(!response.ok) return;
            const data=await response.json();
            setResources(data.getResources);
        };
        getResources();
    },[workspaceId])

    const handleResourceChange=async(newId:string)=>{
        setSaveStatus("Saving...");
        try{
            const response=await fetch(`/api/notes/${id}`,{
                method:"PUT",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify({resourceId:newId || null})
            });
            if(!response.ok){
                const data=await response.json().catch(()=>null);
                setSaveStatus(`Save failed: ${data?.message || "try again"}`);
                return;
            }
            setResourceId(newId);
            setResourceTitle(resources.find((r)=>r.id===newId)?.title || "");
            setSaveStatus("Saved");
        }catch{
            setSaveStatus("Save failed: network problem");
        }
    }

    const handleDelete=async()=>{
        if(deleting) return;
        setDeleting(true);
        try{
            const response=await fetch(`/api/notes/${id}`,{method:"DELETE"});
            if(!response.ok){
                setSaveStatus("Delete failed");
                toast.error("Could not delete the note");
                return;
            }
            toast.success("Note deleted");
            router.push(`/workspaces/${workspaceId}?tab=notes`);
        }catch{
            setSaveStatus("Delete failed: network problem");
            toast.error("Network problem. Check your connection and try again.");
        }finally{
            setDeleting(false);
            setDeleteOpen(false);
        }
    }

    const handleOpenResource=async()=>{
        setMessage("");
        try{
            const response=await fetch(`/api/resources/${resourceId}`);
            if(!response.ok){
                setMessage("Could not open the resource");
                return;
            }
            const data=await response.json();
            // files have a signed link; articles and videos use their own web address
const link=data.signedUrl || (/^https?:\/\//i.test(data.getResource.url) ? data.getResource.url : null);
            if(link){
                window.open(link,"_blank","noopener,noreferrer");
            }else{
                setMessage("This resource has no link to open");
            }
        }catch{
            setMessage("Network problem. Try again.");
        }
    }

    const handleBack=async()=>{
        if(leaving) return;
        setMessage("");
        if(dirty){
            if(!title.trim()){
                setLeaveDialog("untitled");
                return;
            }
            setLeaving(true);
            let saved=false;
            try{
                const response=await fetch(`/api/notes/${id}`,{
                    method:"PUT",
                    headers:{"Content-Type":"application/json"},
                    body:JSON.stringify({title,content})
                });
                saved=response.ok;
                if(saved){
                    fetch(`/api/notes/${id}/ingest`,{method:"POST",keepalive:true});
                }
            }catch{
                saved=false;
            }
            setLeaving(false);
            if(!saved){
                setLeaveDialog("savefail");
                return;
            }
        }
        router.push(`/workspaces/${workspaceId}?tab=notes`);
    }

    const startEditTitle=()=>{
        setDraftTitle(title);
        setEditingTitle(true);
    }

    const saveTitle=()=>{
        const next=draftTitle.trim();
        if(!next) return;
        if(next!==title){
            setTitle(next);
            setDirty(true);      // the normal autosave then saves it
        }
        setEditingTitle(false);
    }

    const cancelTitle=()=>{
        setEditingTitle(false);  // the old title stays
    }

    const leaveNow=()=>{
        setLeaveDialog(null);
        router.push(`/workspaces/${workspaceId}?tab=notes`);
    }

    if(notFound){
        return (
            <div className="mx-auto max-w-md rounded-lg border border-line bg-surface p-6 text-center shadow-card">
                <h1 className="text-lg font-semibold">Note not found</h1>
                <p className="mt-2 text-sm text-muted">It may have been deleted, or the link is wrong.</p>
                <Link href="/dashboard" className={`${secondaryBtn} mt-4 inline-flex items-center`}>Go to Dashboard</Link>
            </div>
        )
    }
    if(loadFailed){
        return (
            <div className="mx-auto max-w-md space-y-3 rounded-lg border border-line bg-surface p-6 text-center shadow-card">
                <p role="alert" className={bannerError}>Could not load this note.</p>
                <button onClick={loadNote} className={secondaryBtn}>Try again</button>
            </div>
        )
    }
    if(loading){
        return (
            <div className="space-y-3">
                <Skeleton className="h-11 w-28" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-72 w-full" />
            </div>
        )
    }

    const needsTitle=dirty && !title.trim();
    const statusText=needsTitle ? "Add a title so this note can be saved." : saveStatus;
    const statusBad=/^(Save failed|Delete failed|Session expired)/.test(saveStatus);
    const statusClass=needsTitle ? "text-warn-ink" : statusBad ? "text-danger-ink" : saveStatus==="Saved" ? "text-ok-ink" : "text-muted";

    return(
        <>
            <ConfirmDialog
                open={deleteOpen}
                title="Delete this note?"
                message="This note and its searchable text will be deleted. This cannot be undone."
                confirmLabel="Delete note"
                danger
                busy={deleting}
                onConfirm={handleDelete}
                onCancel={()=>setDeleteOpen(false)}
            />
            <ConfirmDialog
                open={leaveDialog!==null}
                title="Leave without saving?"
                message={leaveDialog==="untitled"
                    ? "This note has no title, so it cannot be saved. Leave and lose your changes?"
                    : "Could not save your changes. Leave anyway and lose them?"}
                confirmLabel="Leave"
                cancelLabel="Stay and keep editing"
                danger
                onConfirm={leaveNow}
                onCancel={()=>setLeaveDialog(null)}
            />

            <SplitLayout
                mainLabel="Note"
                main={
                    <div>
                        {/* row 1: back, title, edit, delete */}
                        <div className="flex items-center gap-1">
                            <button onClick={handleBack} disabled={leaving} aria-label="Back to notes" className={`${iconBtn} shrink-0`}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M19 12H5M12 19l-7-7 7-7" />
                                </svg>
                            </button>
                            {editingTitle ? (
                                <form
                                    noValidate
                                    onSubmit={(e)=>{e.preventDefault(); saveTitle();}}
                                    className="flex min-w-0 flex-1 flex-wrap gap-2"
                                >
                                    <label htmlFor="note-title" className="sr-only">Note title</label>
                                    <input
                                        id="note-title"
                                        autoFocus
                                        value={draftTitle}
                                        placeholder="Note title"
                                        onChange={(e)=>setDraftTitle(e.target.value)}
                                        onKeyDown={(e)=>{ if(e.key==="Escape"){ e.preventDefault(); cancelTitle(); } }}
                                        className={`${inputClass} flex-1 text-lg font-semibold`}
                                    />
                                    <button type="submit" disabled={!draftTitle.trim()} className={primaryBtn}>Save</button>
                                    <button type="button" onClick={cancelTitle} className={secondaryBtn}>Cancel</button>
                                </form>
                            ) : (
                                <>
                                    <h1 className="min-w-0 truncate font-display text-xl font-extrabold text-accent sm:text-2xl">{title || "Untitled note"}</h1>
                                    <button type="button" onClick={startEditTitle} aria-label="Edit title" className={`${iconBtn} shrink-0`}>
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <path d="M4 20h4L19 9l-4-4L4 16z" />
                                        </svg>
                                    </button>
                                </>
                            )}
                            <button onClick={()=>setDeleteOpen(true)} aria-label="Delete note" className={`${iconBtnDanger} ml-auto shrink-0`}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                                </svg>
                            </button>
                        </div>

                        {/* row 2: linked resource, save status, summarize */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line pb-2">
                            <label htmlFor="note-resource" className="text-sm text-muted">Linked:</label>
                            <select
                                id="note-resource"
                                value={resourceId}
                                onChange={(e)=>handleResourceChange(e.target.value)}
                                className="min-h-11 max-w-[14rem] rounded-lg border border-transparent bg-transparent px-1 text-sm font-semibold text-ink hover:border-line-strong"
                            >
                                <option value="">No resource</option>
                                {resources.map((r)=>(
                                    <option key={r.id} value={r.id}>{r.title}</option>
                                ))}
                            </select>
                            {resourceId && (
                                <button
                                    onClick={handleOpenResource}
                                    aria-label={`Open ${resourceTitle || "resource"}`}
                                    className="min-h-11 text-sm font-semibold text-accent hover:underline"
                                >
                                    Open ↗
                                </button>
                            )}
                            <p aria-live="polite" className={`text-sm ${statusClass}`}>{leaving ? "Saving..." : statusText}</p>
                            <div className="ml-auto">
                                <SummarizeButton noteId={id} floating />
                            </div>
                        </div>

                        {message && <p role="alert" className={`${bannerError} mt-3`}>{message}</p>}

                        <label htmlFor="note-content" className="sr-only">Note content</label>
                        <textarea
                            id="note-content"
                            value={content}
                            placeholder="Write your note here..."
                            onChange={(e)=>{setContent(e.target.value); setDirty(true);}}
                            className="mt-3 h-[calc(100vh-11rem)] min-h-[20rem] w-full resize-y rounded-lg border border-line bg-surface p-4 text-base leading-7 text-ink shadow-card placeholder:text-muted sm:p-6"
                        />
                    </div>
                }
                renderSide={(onClose)=>(
                    <AskAIPanel
                        workspaceId={workspaceId}
                        workspaceName="this workspace"
                        noteId={id}
                        onClose={onClose}
                        suggestions={["Summarize this note", "Explain this note in simple terms", "Turn this note into bullet points"]}
                    />
                )}
            />
        </>
    )
}