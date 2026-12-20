"use client";
import { useState,useEffect } from "react";
import { useRouter,useParams } from "next/navigation";
import SummarizeButton from "@/components/SummarizeButton";
import AskAIPanel from "@/components/AskAIPanel";
import Skeleton from "@/components/Skeleton";
import LogoutButton from "@/components/LogoutButton";

export default function Note(){
    const {id}=useParams<{id:string}>();
    const [title,setTitle]=useState("");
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
        if(!window.confirm("Delete this note? This cannot be undone.")){
            return;
        }
        try{
            const response=await fetch(`/api/notes/${id}`,{method:"DELETE"});
            if(!response.ok){
                setSaveStatus("Delete failed");
                return;
            }
            router.push(`/workspaces/${workspaceId}?tab=notes`);
        }catch{
            setSaveStatus("Delete failed: network problem");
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
            const link=data.getResource.type==="PDF" ? data.signedUrl : data.getResource.url;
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
        setMessage("");
        if(dirty){
            if(!title.trim()){
                if(!window.confirm("This note has no title, so it cannot be saved. Leave and lose your changes?")){
                    return;
                }
            }else{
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
                if(!saved && !window.confirm("Could not save your changes. Leave anyway and lose them?")){
                    return;
                }
            }
        }
        router.push(`/workspaces/${workspaceId}?tab=notes`);
    }

      if(notFound){
        return <p>Note not found</p>
    }
    if(loadFailed){
        return (
            <div>
                <p>Could not load this note.</p>
                <button onClick={loadNote}>Try again</button>
            </div>
        )
    }
    if(loading){
        return (
            <div className="space-y-3">
                <Skeleton className="h-8 w-1/3" />
                <Skeleton className="h-48 w-full" />
            </div>
        )
    }

    return(
        <>
                <div className="flex gap-6 items-start">
        <div className="w-2/3">
            <button onClick={handleBack}>← Back</button>
            <LogoutButton />
                        <select value={resourceId} onChange={(e)=>handleResourceChange(e.target.value)}>
                <option value="">No resource</option>
                {resources.map((r)=>(
                    <option key={r.id} value={r.id}>{r.title}</option>
                ))}
            </select>
                              {resourceId && (
                <div>
                    <p>Linked to: {resourceTitle}</p>
                    <button onClick={handleOpenResource}>Open</button>
                </div>
            )}
             <p>{saveStatus}</p>
             {message && <p className="text-red-600">{message}</p>}
                       <input value={title} onChange={(e)=>{setTitle(e.target.value); setDirty(true);}} />
            <textarea rows={15} value={content} onChange={(e)=>{setContent(e.target.value); setDirty(true);}} />
                            <SummarizeButton noteId={id} />
                            <button onClick={handleDelete}>Delete Note</button>
                                    </div>
        <div className="w-1/3 sticky top-4">
            <AskAIPanel
                workspaceId={workspaceId}
                workspaceName="this workspace"
                noteId={id}
                suggestions={["Summarize this note", "Explain this note in simple terms", "Turn this note into bullet points"]}
            />
        </div>
        </div>
        </>
    )
}