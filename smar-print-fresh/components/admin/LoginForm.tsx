"use client";
import { useState } from "react";
import Link from "next/link";
export default function LoginForm() {
  const [password,setPassword]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");const r=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});const d=await r.json();if(r.ok)location.href="/admin/dashboard";else setError(d.error||"Login failed");setBusy(false);}
  return <main className="min-h-screen flex items-center justify-center p-4"><form onSubmit={submit} className="card w-full max-w-md p-7"><div className="text-3xl font-black text-blue-800">Smar Print</div><h1 className="text-xl font-bold mt-5">Admin Login</h1><p className="text-sm text-slate-500 mt-1 mb-5">প্রাইভেট ড্যাশবোর্ডে প্রবেশ করতে পাসওয়ার্ড দিন।</p><input className="field" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Admin password" required/>{error&&<p className="text-sm text-red-600 mt-3">{error}</p>}<button disabled={busy} className="btn btn-primary w-full mt-5">{busy?"Checking...":"Login"}</button><Link className="block text-center text-xs text-slate-400 mt-5" href="/">Public page</Link></form></main>;
}