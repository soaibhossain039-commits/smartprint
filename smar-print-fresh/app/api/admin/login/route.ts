import { NextRequest, NextResponse } from "next/server";
import { loginAdmin } from "@/lib/auth";
export async function POST(req:NextRequest){
  try { const {password}=await req.json(); await loginAdmin(String(password||"")); return NextResponse.json({ok:true}); }
  catch(e){ return NextResponse.json({error:e instanceof Error?e.message:"Login failed"},{status:401}); }
}