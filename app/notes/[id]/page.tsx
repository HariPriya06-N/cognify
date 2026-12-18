"use client";
import { useState,useEffect } from "react";
import { useRouter,useParams } from "next/navigation";
import SummarizeButton from "@/components/SummarizeButton";
import AskAIPanel from "@/components/AskAIPanel";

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

    useEffect(()=>{
        const getNote=async()=>{
            const response=await fetch(`/api/notes/${id}`);
            if(response.status===401){
                router.push("/login");
                return;
            }
            if(!response.ok){
                setNotFound(true);
                return;
            }
            const data=await response.json();
          setTitle(data.getNote.title);
          setContent(data.getNote.content);
          setWorkspaceId(data.getNote.workspaceId);
          setResourceId(data.getNote.resourceId || "");
          setResourceTitle(data.getNote.resource?.title || "");
          setLoading(false);

        }
        getNote();
    },[id])


        useEffect(()=>{
        if(!dirty || !title.trim()){
            return;
        }
        const timer=setTimeout(async()=>{
            setSaveStatus("Saving...");
            const response=await fetch(`/api/notes/${id}`,{
                method:"PUT",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify({title,content})
            });
            setSaveStatus(response.ok ? "Saved" : "Save failed");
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
        const response=await fetch(`/api/notes/${id}`,{
            method:"PUT",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({resourceId:newId || null})
        });
        if(!response.ok){
            setSaveStatus("Save failed");
            return;
        }
        setResourceId(newId);
        setResourceTitle(resources.find((r)=>r.id===newId)?.title || "");
        setSaveStatus("Saved");
    }


       const handleDelete=async()=>{
        if(!window.confirm("Delete this note? This cannot be undone.")){
            return;
        }
        const response=await fetch(`/api/notes/${id}`,{method:"DELETE"});
        if(!response.ok){
            setSaveStatus("Delete failed");
            return;
        }
        router.push(`/workspaces/${workspaceId}?tab=notes`);
    }

        const handleOpenResource=async()=>{
        const response=await fetch(`/api/resources/${resourceId}`);
        if(!response.ok){
            return;
        }
        const data=await response.json();
        const link=data.getResource.type==="PDF" ? data.signedUrl : data.getResource.url;
        if(link){
            window.open(link,"_blank","noopener,noreferrer");
        }
    }


    const handleBack=async()=>{
        if(dirty && title.trim()){
            const response=await fetch(`/api/notes/${id}`,{
                method:"PUT",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify({title,content})
            });
            if(response.ok){
                fetch(`/api/notes/${id}/ingest`,{method:"POST",keepalive:true});
            }
        }
        router.push(`/workspaces/${workspaceId}?tab=notes`);
    }

    if(notFound){
        return <p>Note not found</p>
    }
    if(loading){
        return <p>Loading ....</p>
    }

    return(
        <>
                <div className="flex gap-6 items-start">
        <div className="w-2/3">
            <button onClick={handleBack}>← Back</button>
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