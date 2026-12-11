import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { uploadToDrive, sendToTelegram, persistSubmissionFile } from "@/lib/storage";
import { generateDocx, convertDocxToPdf } from "@/lib/generate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const customerName = String(form.get("customerName") || "").trim();
    const category = String(form.get("category") || "");
    const rawData = String(form.get("formData") || "{}");
    const files = form.getAll("files").filter((v): v is File => v instanceof File);
    const db = supabaseAdmin();
    const {data:appSettings}=await db.from("app_settings").select("max_upload_mb").eq("id",1).single();
    const maxUploadMb=Math.min(25,Math.max(1,Number(appSettings?.max_upload_mb)||25));
    if (!customerName) return NextResponse.json({error:"Customer name is required."},{status:400});
    if (!["photo","assignment","lab","other"].includes(category)) return NextResponse.json({error:"Invalid category."},{status:400});
    if (!files.length && !["assignment","lab"].includes(category)) return NextResponse.json({error:"At least one file is required."},{status:400});
    if (files.length > 40) return NextResponse.json({error:"Maximum 40 files per order."},{status:400});
    if (files.some(f=>f.size>maxUploadMb*1024*1024)) return NextResponse.json({error:`Each file must be ${maxUploadMb} MB or smaller.`},{status:400});
    const formData = JSON.parse(rawData);
    if(category === "assignment" || category === "lab") {
      const fieldMap:Record<string,string> = {
        "Department Name":"department_name", "Course Code":"course_code", "Course Title":"course_title",
        "Assignment Topic":"assignment_topic", "Experiment Name":"experiment_name", "Student Name":"student_name",
        "Student ID":"student_id", "Section":"section", "Semester":"semester", "Year":"year",
        "Student Department":"student_department", "Course Teacher":"course_teacher", "Designation":"designation",
        "Teacher Department":"teacher_department", "Submission Date":"submission_date"
      };
      const normalized:Record<string,unknown>={};
      for(const [key,value] of Object.entries(formData)) normalized[fieldMap[key]||key]=value;
      const docx=await generateDocx(category as "assignment"|"lab",normalized,String(formData.template||"default"));
      const pdf=await convertDocxToPdf(docx);
      files.push(new File([new Uint8Array(docx)],`${category}-cover.docx`,{type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"}));
      files.push(new File([new Uint8Array(pdf)],`${category}-cover.pdf`,{type:"application/pdf"}));
    }
    const stamp = new Date();
    const orderNo = `SP-${stamp.toISOString().slice(2,10).replaceAll("-","")}-${Math.floor(1000+Math.random()*9000)}`;
    const {data: order,error} = await db.from("submissions").insert({
      order_no:orderNo, customer_name:customerName, category, form_data:formData,
      status:"New", drive_backup_status:"pending", telegram_backup_status:"pending"
    }).select().single();
    if(error) throw error;
    const driveFiles:any[] = [];
    const telegramIds:any[] = [];
    const failures:string[] = [];
    for(const file of files) {
      let driveId:string|null = null, telegramId:string|null = null;
      try { const d=await uploadToDrive(file,orderNo); driveId=d.id; driveFiles.push({id:d.id,name:d.name}); }
      catch(e) { failures.push(`Drive: ${e instanceof Error?e.message:"failed"}`); }
      try { const t=await sendToTelegram(file,orderNo); telegramId=String(t.message_id); telegramIds.push({message_id:t.message_id,file_id:t.file_id}); }
      catch(e) { failures.push(`Telegram: ${e instanceof Error?e.message:"failed"}`); }
      await persistSubmissionFile({
        submission_id:order.id, original_name:file.name, mime_type:file.type||"application/octet-stream",
        size_bytes:file.size, drive_file_id:driveId, telegram_file_id:telegramId
      });
    }
    await db.from("submissions").update({
      drive_files:driveFiles, telegram_message_ids:telegramIds,
      drive_backup_status:driveFiles.length===files.length?"complete":"partial",
      telegram_backup_status:telegramIds.length===files.length?"complete":"partial",
      backup_error:failures.join(" | ")||null
    }).eq("id",order.id);
    if(driveFiles.length===0) return NextResponse.json({error:"ফাইল Google Drive-এ সংরক্ষণ করা যায়নি। অর্ডার তৈরি হয়েছে; Admin-কে জানান।",orderNo},{status:502});
    return NextResponse.json({ok:true,orderNo,backup:{drive:driveFiles.length,telegram:telegramIds.length,errors:failures}});
  } catch(e) {
    return NextResponse.json({error:e instanceof Error?e.message:"Unexpected server error."},{status:500});
  }
}