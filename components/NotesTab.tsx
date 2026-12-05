
"use client";
import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useState,useEffect } from "react";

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
    
   
    useEffect(()=>{
        const getNotes=async()=>{
            const response=await fetch(`/api/workspaces/${workspaceId}/notes`);
            if(response.status===401){
                router.push("/login");
                return;
            }
            if(!response.ok){
                return;
            }

            const data=await response.json();
            setNotes(data.getNotes);

        };
        getNotes();

    },[workspaceId])

    const handleCreate=async()=>{
         if(!title.trim()){
            return;
        }
        const response=await fetch(`/api/workspaces/${workspaceId}/notes`,{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({title})
        })
        if(!response.ok){
            return;
        }
         const data=await response.json();
         router.push(`/notes/${data.newNote.id}`);
    }


    return(
        <>
        <h2>Notes</h2>
        {notes.length===0 && <p>No Notes Available</p>}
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
                <button onClick={handleCreate}>Create</button>
            </div>
        )}
        </>
    )

}