import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";
async function accessToken() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) throw new Error("Google Drive configuration is missing.");
  const response = await fetch("https://oauth2.googleapis.com/token", { method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded"}, body:new URLSearchParams({client_id:GOOGLE_CLIENT_ID,client_secret:GOOGLE_CLIENT_SECRET,refresh_token:GOOGLE_REFRESH_TOKEN,grant_type:"refresh_token"}) });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error("Google Drive authorization failed.");
  return data.access_token as string;
}
export async function GET(_req: NextRequest, { params }: { params: Promise<{id:string;fileId:string}> }) {
  if (!(await isAdmin())) return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const {id,fileId}=await params;
    const db=supabaseAdmin();
    const {data:file,error}=await db.from("submission_files").select("original_name,mime_type,drive_file_id").eq("id",fileId).eq("submission_id",id).single();
    if(error||!file?.drive_file_id) return NextResponse.json({error:"File not found"},{status:404});
    const token=await accessToken();
    const response=await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.drive_file_id)}?alt=media`,{headers:{Authorization:`Bearer ${token}`}});
    if(!response.ok) throw new Error("Could not download from Google Drive.");
    return new NextResponse(response.body,{headers:{"Content-Type":file.mime_type||"application/octet-stream","Content-Disposition":`attachment; filename*=UTF-8''${encodeURIComponent(file.original_name)}`}});
  } catch(e) { return NextResponse.json({error:e instanceof Error?e.message:"Download failed"},{status:500}); }
}
