"use client";
import {useEffect, useState} from "react";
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

export default function ForgotPassword(){
    const [email,setEmail]=useState("");
    const [code,setCode]=useState("");
    const [password,setPassword]=useState("");
    const [step,setStep]=useState<"email" | "reset" | "done">("email");
    const [wait,setWait]=useState(0);
    const [error,setError]=useState("");
    const [loading,setLoading]=useState(false);

    useEffect(()=>{
        if(wait<=0) return;
        const timer=setTimeout(()=>setWait(wait-1),1000);
        return ()=>clearTimeout(timer);
    },[wait]);

    const post=async (url:string, body:object, onOk:()=>void)=>{
        setError("");
        setLoading(true);
        try{
            const response=await fetch(url,{
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify(body),
            });
            const data=await response.json();
            if(response.ok) onOk();
            else setError(data.message || "Something went wrong");
        }catch{
            setError("Network problem. Check your connection and try again.");
        }finally{
            setLoading(false);
        }
    };

    const sendCode=()=>post("/api/forgot-password/send-code",{email},()=>{
        setStep("reset");
        setWait(60);
    });

    const resetPassword=()=>post("/api/forgot-password/reset",{email,code,password},()=>setStep("done"));

    const title = step==="email" ? "Forgot password" : step==="reset" ? "Set a new password" : "Password changed";
    const subtitle = step==="email" ? "We'll email you a 6-digit code."
        : step==="reset" ? `If ${email.trim()} has an account, a code is on its way.`
        : "You can now log in with your new password.";

    return(
        <AuthLayout
            title={title}
            subtitle={subtitle}
            footer={
                <Link href="/login" className="font-semibold text-accent-ink underline">
                    Back to log in
                </Link>
            }
        >
            {step!=="done" && (
                <form
                    noValidate
                    onSubmit={(e)=>{ e.preventDefault(); if(step==="email") sendCode(); else resetPassword(); }}
                    className="flex flex-col gap-4"
                >
                    {step==="email" ? (
                        <div>
                            <label htmlFor="email" className={labelClass}>Email</label>
                            <input id="email" type="email" autoComplete="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="Enter email" className={inputClass} />
                        </div>
                    ) : (
                        <>
                            <div>
                                <label htmlFor="code" className={labelClass}>Code</label>
                                <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e)=>setCode(e.target.value.replace(/\D/g,""))} placeholder="123456" className={inputClass} />
                                <p className="mt-1 text-sm text-muted">It expires in 10 minutes. Check Spam too.</p>
                            </div>
                            <div>
                                <label htmlFor="password" className={labelClass}>New password</label>
                                <PasswordInput id="password" autoComplete="new-password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Enter new password" />
                                <p className="mt-1 text-sm text-muted">At least 8 characters, with a letter and a number.</p>
                            </div>
                        </>
                    )}
                    {error && (
                        <p role="alert" className="rounded-lg border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger-ink">
                            {error}
                        </p>
                    )}
                    <button type="submit" disabled={loading} className={buttonClass}>
                        {loading ? "Please wait..." : step==="email" ? "Send code" : "Change password"}
                    </button>
                    {step==="reset" && (
                        <div className="flex flex-wrap justify-between gap-2">
                            <button type="button" onClick={()=>{ setStep("email"); setCode(""); setError(""); }} className={linkButtonClass}>
                                Change email
                            </button>
                            <button type="button" onClick={sendCode} disabled={loading || wait>0} className={linkButtonClass}>
                                {wait>0 ? `Resend code in ${wait}s` : "Resend code"}
                            </button>
                        </div>
                    )}
                </form>
            )}
        </AuthLayout>
    )
}