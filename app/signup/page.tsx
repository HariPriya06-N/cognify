"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";



export default function SignUp(){
    const [email,setEmail]=useState("");
    const [password,setPassword]=useState("");
    const router=useRouter();
    const [error,setError]=useState("");
    const [loading,setLoading]=useState(false);

    // Live hints only. The server checks the same rules, because the browser can be bypassed.
    const rules=[
        {ok:password.length>=8, text:"At least 8 characters"},
        {ok:/[A-Za-z]/.test(password) && /[0-9]/.test(password), text:"At least one letter and one number"},
    ];


    const handleSignup=async ()=>{
        setError("");
        setLoading(true);
        try{
            const response=await fetch("/api/signup",{
                method :"POST",
                headers:{"Content-Type": "application/json"},
                body : JSON.stringify({email,password}),
            });
            const data =await response.json();
            if(response.ok){
                router.push("/login");
                return;
            }
            setError(data.message || "Could not sign up");
        }catch{
            setError("Network problem. Check your connection and try again.");
        }finally{
            setLoading(false);
        }
    };
    
    return(
        <>
       <div className="flex flex-col gap-2">
         <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)}  placeholder="Enter email"className="border border-gray-400 px-2 py-1 block mb-2 text-black w-64 h-8"></input>
        <input type="password" value={password} onChange={(e)=> setPassword(e.target.value)}  placeholder="Enter password"className="border border-gray-400 px-2 py-1 block mb-2 text-black w-64 h-8"></input>
        <ul className="text-sm">
            {rules.map((r)=>(
                <li key={r.text}>{r.ok ? "✓" : "✗"} {r.text}</li>
            ))}
        </ul>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button onClick={handleSignup} disabled={loading}>{loading ? "Creating..." : "Sign Up"}</button>
       </div>
        </>
    )
}