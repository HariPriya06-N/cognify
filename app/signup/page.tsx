"use client";
import {useEffect, useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import AuthLayout from "@/components/AuthLayout";
import PasswordInput from "@/components/PasswordInput";

const labelClass = "mb-1 block text-sm font-medium";
const inputClass =
    "min-h-11 w-full rounded-lg border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-muted";
const buttonClass =
    "min-h-11 rounded-lg bg-accent px-4 text-base font-semibold text-white transition-colors duration-150 hover:bg-accent-hover disabled:opacity-60";
const linkButtonClass =
    "min-h-11 text-sm font-semibold text-accent-ink underline disabled:no-underline disabled:opacity-60";

export default function SignUp(){
    const [email,setEmail]=useState("");
    const [password,setPassword]=useState("");
    const [code,setCode]=useState("");
    const [step,setStep]=useState<"details" | "code">("details");
    const [wait,setWait]=useState(0); // seconds until "Resend" is allowed
    const router=useRouter();
    const [error,setError]=useState("");
    const [loading,setLoading]=useState(false);

    // Count down one second at a time
    useEffect(()=>{
        if(wait<=0) return;
        const timer=setTimeout(()=>setWait(wait-1),1000);
        return ()=>clearTimeout(timer);
    },[wait]);

    // Live hints only. The server checks the same rules, because the browser can be bypassed.
    const rules=[
        {ok:password.length>=8, text:"At least 8 characters"},
        {ok:/[A-Za-z]/.test(password) && /[0-9]/.test(password), text:"At least one letter and one number"},
    ];

    const sendCode=async ()=>{
        setError("");
        setLoading(true);
        try{
            const response=await fetch("/api/signup/send-code",{
                method :"POST",
                headers:{"Content-Type": "application/json"},
                body : JSON.stringify({email,password}),
            });
            const data =await response.json();
            // 429 means a code was sent less than a minute ago, so the code step is still right
            if(response.ok || response.status===429){
                setStep("code");
                setWait(60);
            }
            if(!response.ok) setError(data.message || "Could not send the code");
        }catch{
            setError("Network problem. Check your connection and try again.");
        }finally{
            setLoading(false);
        }
    };

    const handleSignup=async ()=>{
        setError("");
        setLoading(true);
        try{
            const response=await fetch("/api/signup",{
                method :"POST",
                headers:{"Content-Type": "application/json"},
                body : JSON.stringify({email,password,code}),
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

    const changeEmail=()=>{
        setStep("details");
        setCode("");
        setError("");
    };

    return(
        <AuthLayout
            title={step==="details" ? "Create your account" : "Check your email"}
            subtitle={step==="details" ? "Start keeping your learning in one place." : `Enter the 6-digit code sent to ${email.trim()}`}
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
                onSubmit={(e)=>{ e.preventDefault(); if(step==="details") sendCode(); else handleSignup(); }}
                className="flex flex-col gap-4"
            >
                {step==="details" ? (
                    <>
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
                    </>
                ) : (
                    <div>
                        <label htmlFor="code" className={labelClass}>Code</label>
                        <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e)=>setCode(e.target.value.replace(/\D/g,""))} placeholder="123456" className={inputClass} />
                        <p className="mt-1 text-sm text-muted">It expires in 10 minutes. Check Spam if you don&apos;t see it.</p>
                    </div>
                )}
                {error && (
                    <p role="alert" className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger-ink">
                        {error}
                    </p>
                )}
                {step==="details" && (
                    <details className="text-sm leading-6 text-muted">
                        <summary className="cursor-pointer list-none">
                            Google may use your content. Don&apos;t add private data.{" "}
                            <span className="font-semibold text-accent-ink underline">Learn more</span>
                        </summary>
                        <p className="mt-2">
                            Cognify uses Google&apos;s Gemini API on its free tier. The text of your notes, files and links, and your questions, are sent to Google to answer them. On the free tier, Google may use this content, and reviewers may read it, to improve its products. Please do not add sensitive, confidential or personal information. Your files are stored with Supabase.{" "}
                            <Link href="/privacy" className="font-semibold underline">Read the privacy page</Link>
                        </p>
                    </details>
                )}
                <button type="submit" disabled={loading} className={buttonClass}>
                    {step==="details"
                        ? (loading ? "Sending..." : "Send code")
                        : (loading ? "Please wait..." : "Create account")}
                </button>
                {step==="code" && (
                    <div className="flex flex-wrap justify-between gap-2">
                        <button type="button" onClick={changeEmail} className={linkButtonClass}>
                            Change email
                        </button>
                        <button type="button" onClick={sendCode} disabled={loading || wait>0} className={linkButtonClass}>
                            {wait>0 ? `Resend code in ${wait}s` : "Resend code"}
                        </button>
                    </div>
                )}
            </form>
        </AuthLayout>
    )
}