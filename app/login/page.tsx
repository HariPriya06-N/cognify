"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import AuthLayout from "@/components/AuthLayout";
import PasswordInput from "@/components/PasswordInput";

const labelClass = "mb-1 block text-sm font-medium";
const inputClass =
    "min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-muted";
const buttonClass =
    "min-h-11 rounded-lg bg-accent px-4 text-base font-semibold text-white transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60";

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
        <AuthLayout
            title="Welcome back"
            headline={["Pick up right", "where you paused."]}
            subtitle="Log in to continue learning."
            footer={
                <>
                    New to Cognify?{" "}
                    <Link href="/signup" className="font-semibold text-accent-ink underline">
                        Create an account
                    </Link>
                </>
            }
        >
            <form
                noValidate
                onSubmit={(e)=>{ e.preventDefault(); handleLogin(); }}
                className="flex flex-col gap-4"
            >
                <div>
                    <label htmlFor="email" className={labelClass}>Email</label>
                    <input id="email" type="email" autoComplete="email" value={email} onChange={(e)=> setEmail(e.target.value)} placeholder="Enter email" className={inputClass} />
                </div>
                <div>
                    <label htmlFor="password" className={labelClass}>Password</label>
                    <PasswordInput id="password" autoComplete="current-password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Enter password" />
                    <div className="mt-1 text-right">
                        <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-ink underline">
                            Forgot password?
                        </Link>
                    </div>
                </div>
                {error && (
                    <p role="alert" className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger-ink">
                        {error}
                    </p>
                )}
                <button type="submit" disabled={loading} className={buttonClass}>
                    {loading ? "Logging in..." : "Login"}
                </button>
            </form>
        </AuthLayout>
    )
}