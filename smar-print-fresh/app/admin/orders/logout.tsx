"use client";export default function Logout(){return <button className="btn secondary" onClick={async()=>{await fetch("/api/admin/logout",{method:"POST"});location.href="/admin"}}>Logout</button>}
