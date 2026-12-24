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
        <AuthLayout
            title="Create your account"
            subtitle="Start keeping your learning in one place."
            footer={
                <>
                    Already have an account?{" "}
                    <Link href="/login" className="font-semibold text-accent-ink underline">
                        Log in
                    </Link>
                </>
            }
        >
            <form
                noValidate
                onSubmit={(e)=>{ e.preventDefault(); handleSignup(); }}
                className="flex flex-col gap-4"
            >
                <div>
                    <label htmlFor="email" className={labelClass}>Email</label>
                    <input id="email" type="email" autoComplete="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="Enter email" className={inputClass} />
                </div>
                <div>
                    <label htmlFor="password" className={labelClass}>Password</label>
                    <PasswordInput id="password" autoComplete="new-password" value={password} onChange={(e)=> setPassword(e.target.value)} placeholder="Enter password" />
                </div>
                <ul className="space-y-1 text-sm">
                    {rules.map((r)=>(
                        <li key={r.text} className={r.ok ? "text-ok-ink" : "text-muted"}>
                            {r.ok ? "✓" : "✗"} {r.text}
                        </li>
                    ))}
                </ul>
                {error && (
                    <p role="alert" className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger-ink">
                        {error}
                    </p>
                )}
                <div className="rounded-lg border border-warn-line bg-warn-bg p-3 text-sm leading-6 text-warn-ink">
                    <p>
                        Cognify uses Google&apos;s Gemini API on its free tier. The text of your notes, files and links, and your questions, are sent to Google to answer them. On the free tier, Google may use this content, and reviewers may read it, to improve its products. Please do not add sensitive, confidential or personal information. Your files are stored with Supabase.
                    </p>
                    <p className="mt-2">
                        <Link href="/privacy" className="font-semibold underline">Read the privacy page</Link>
                    </p>
                </div>
                <button type="submit" disabled={loading} className={buttonClass}>
                    {loading ? "Creating..." : "Sign Up"}
                </button>
            </form>
        </AuthLayout>
    )
}