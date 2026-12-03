"use client"
import {useRouter} from "next/navigation";
import {useState,useEffect} from "react";


type Workspace={
  id:string;
  name:string;
  description:string;
  createdAt: string;
}
export default function Dashboard() {

  const [workspace,setWorkspace]=useState<Workspace []>([]);
  const [showForm,setShowForm]=useState(false);
  const [name,setName]=useState("");
  const [description,setDescription]=useState("");
  const [editingId,setEditingId]=useState<string | null>(null);
  const[editName,setEditName]=useState("");
  const [editDescription,setEditDescription]=useState("");
  const startEdit=(ws:Workspace)=>{
    setEditingId(ws.id);
    setEditName(ws.name);
    setEditDescription(ws.description);

  }


  useEffect(()=>{
    const getWorkspace=async()=>{
      const response= await fetch ("/api/workspaces");
      const data= await response.json();
      console.log("fetched data:", data.workspace);
      setWorkspace(data.workspace);
     
    };
    getWorkspace();
   

  },[])
  const router=useRouter();
  const handleLogout=async()=>{
    const resposne =await fetch("/api/logout",{
      method :"POST",
      headers: {"Content-Type":"application/json"},
      
    })
    if(resposne.ok){
      router.push("/login");
    }
  };
 const handleCreate=async()=>{
  const resposne=await fetch("/api/workspaces",{
        method : "POST",
        headers : {"Content-Type": "application/json"},
        body : JSON.stringify({name,description})
  })
  const data=await resposne.json();
  setWorkspace([...workspace,data.workspace]);
  setName("");
  setDescription("");
  setShowForm(false);

 }

 const handleEdit=async(id:string)=>{
  const resposne= await fetch(`/api/workspaces/${id}`,{
    method : "PUT",
    headers : {"Content-Type":"application/json"},
    body:JSON.stringify({name : editName,description:editDescription}),
  });
  const data=await resposne.json();
  setWorkspace(workspace.map((ws)=>(ws.id === id? data : ws)));
  setEditingId(null);

 }

 const handleDelete=async (id:string)=>{
  await fetch(`/api/workspaces/${id}`,{method: "DELETE"});
  setWorkspace(workspace.filter((ws)=> ws.id !==id));
 }

  return(
    <>

      {workspace.map((ws) => (
  <div key={ws.id}>
    {editingId === ws.id ? (
      <div>
        <input value={editName} onChange={(e) => setEditName(e.target.value)} />
        <input value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
        <button onClick={() => handleEdit(ws.id)}>Save</button>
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
      <button onClick={handleLogout}>Logout</button>
      <button onClick={()=>{setShowForm(true)}}>+ New Workspace</button>
      
     {showForm && (
      <div>
        <input value={name} onChange={(e)=> setName(e.target.value)}></input>
        <input value={description} onChange={(e)=>setDescription(e.target.value)}></input>
        <button onClick={handleCreate}>Create</button>
      </div>
     )}


    </>
  )
}