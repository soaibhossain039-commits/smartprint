import { NextRequest,NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
export const runtime='nodejs';
const bucket=()=>process.env.SUPABASE_TEMPLATE_BUCKET||'smar-print-templates';
export async function GET(){
 if(!(await isAdmin())) return NextResponse.json({error:'Unauthorized'},{status:401});
 const {data,error}=await supabaseAdmin().from('templates').select('id,category,name,description,is_default,is_active,field_config,created_at').order('created_at',{ascending:false});
 if(error)return NextResponse.json({error:error.message},{status:500});
 return NextResponse.json({templates:data||[]});
}
export async function POST(req:NextRequest){
 if(!(await isAdmin())) return NextResponse.json({error:'Unauthorized'},{status:401});
 try{
  const f=await req.formData(); const file=f.get('file');
  const category=String(f.get('category')||''); const name=String(f.get('name')||'').trim();
  const description=String(f.get('description')||''); const raw=String(f.get('field_config')||'{}');
  if(!(file instanceof File)||!file.name.toLowerCase().endsWith('.docx'))return NextResponse.json({error:'শুধু .docx Word Template আপলোড করুন।'},{status:400});
  if(!['assignment','lab'].includes(category)||!name)return NextResponse.json({error:'নাম ও সঠিক ক্যাটাগরি দিন।'},{status:400});
  if(file.size>10*1024*1024)return NextResponse.json({error:'Template সর্বোচ্চ ১০ MB হতে পারবে।'},{status:400});
  const mapping=JSON.parse(raw); if(!mapping||typeof mapping!=='object'||Array.isArray(mapping))throw new Error('Field mapping JSON সঠিক নয়।');
  const db=supabaseAdmin(); const path=`${category}/${crypto.randomUUID()}.docx`;
  const {error:uploadError}=await db.storage.from(bucket()).upload(path,file,{contentType:file.type||'application/vnd.openxmlformats-officedocument.wordprocessingml.document',upsert:false});
  if(uploadError)throw uploadError;
  const {data,error}=await db.from('templates').insert({category,name,description,docx_path:path,field_config:mapping,is_default:false,is_active:true}).select('id,name,category').single();
  if(error){await db.storage.from(bucket()).remove([path]);throw error;}
  return NextResponse.json({ok:true,template:data});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Template upload failed.'},{status:500});}
}
export async function PATCH(req:NextRequest){
 if(!(await isAdmin()))return NextResponse.json({error:'Unauthorized'},{status:401});
 const {id,is_active}=await req.json(); const {error}=await supabaseAdmin().from('templates').update({is_active:Boolean(is_active)}).eq('id',id);
 if(error)return NextResponse.json({error:error.message},{status:500}); return NextResponse.json({ok:true});
}
