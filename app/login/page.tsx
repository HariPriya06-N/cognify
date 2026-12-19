"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";

export default function Login(){
    const [email,setEmail]=useState("");
    const [password,setPassword]=useState("");
    const [error,setError]=useState("");
    const [loading,setLoading]=useState(false);
    const router=useRouter();

    const handleLogin=async ()=>{
        if(loading) return;
        setError("");
        setLoading(true);
        try{
            const response =await fetch("/api/login",{
               method :"POST",
               headers :{"Content-Type":"application/json"},
               body : JSON.stringify({email,password}),
            });
            if(response.ok){
                router.push("/dashboard");
                return;
            }
            const data=await response.json().catch(()=>null);
            setError(data?.message || "Could not log in. Try again.");
        }catch{
            setError("Network problem. Check your connection and try again.");
        }finally{
            setLoading(false);
        }
    };

    return(
        <>
        <div className="flex flex-col gap-2">
            <input type="email" value={email} onChange={(e)=> setEmail(e.target.value)} placeholder="Enter email" className="border border-gray-400 px-2 py-1 block mb-2 text-black w-64 h-8"></input>
            <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)}  placeholder="Enter password"className="border border-gray-400 px-2 py-1 block mb-2 text-black w-64 h-8"></input>
            {error && <p className="text-red-500">{error}</p>}
            <button onClick={handleLogin} disabled={loading}>{loading ? "Logging in..." : "Login"}</button>
        </div>
        </>
    )
}