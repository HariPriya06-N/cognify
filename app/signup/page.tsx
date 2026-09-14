"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";



export default function SignUp(){
    const [email,setEmail]=useState("");
    const [password,setPassword]=useState("");
    const router=useRouter();


    const handleSignup=async ()=>{
    const  response=await fetch("/api/signup",{
        method :"POST",
        headers:{"Content-Type": "application/json"},
        body : JSON.stringify({email,password}),
    });
    const data =await response.json();
    console.log(data);
    if(response.ok){
        router.push("/login");
    }
};
    
    return(
        <>
       <div className="flex flex-col gap-2">
         <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)}  placeholder="Enter email"className="border border-gray-400 px-2 py-1 block mb-2 text-black w-64 h-8"></input>
        <input type="password" value={password} onChange={(e)=> setPassword(e.target.value)}  placeholder="Enter password"className="border border-gray-400 px-2 py-1 block mb-2 text-black w-64 h-8"></input>
        <button onClick={handleSignup}>Sign Up</button>
       </div>
        </>
    )
}