import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import LogoutButton from "@/components/admin/LogoutButton";
import OrderStatus from "@/components/admin/OrderStatus";

export const dynamic = "force-dynamic";
export default async function OrderDetails({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const { id } = await params;
  const db = supabaseAdmin();
  const { data: order, error } = await db.from("submissions").select("*").eq("id", id).single();
  if (error || !order) notFound();
  const { data: files } = await db.from("submission_files").select("*").eq("submission_id", id).order("created_at");
  const details = order.form_data || {};
  return <main className="min-h-screen"><header className="bg-white border-b p-4"><div className="max-w-5xl mx-auto flex justify-between items-center"><b className="text-xl text-blue-800">Smar Print · Admin</b><div className="flex gap-2"><Link className="btn btn-secondary" href="/admin/dashboard">Inbox</Link><LogoutButton/></div></div></header><div className="max-w-5xl mx-auto p-4 md:p-7"><Link href="/admin/dashboard" className="text-sm text-blue-700">← Inbox</Link><div className="flex flex-wrap justify-between gap-3 items-start mt-4 mb-5"><div><h1 className="text-2xl font-black">{order.customer_name}</h1><p className="text-sm text-slate-500">{order.order_no} · {order.category} · {new Date(order.created_at).toLocaleString("en-GB")}</p></div><div className="flex flex-col items-end gap-2"><span className="rounded-full bg-blue-50 text-blue-700 px-3 py-2 text-sm">{order.status}</span><OrderStatus id={id} initial={order.status}/></div></div><section className="card p-5 mb-4"><h2 className="font-bold mb-3">জমা দেওয়া তথ্য</h2><div className="grid sm:grid-cols-2 gap-3">{Object.entries(details).filter(([k,v])=>k!=="enhance"&&k!=="photosPerPage"&&v!==""&&v!==null&&v!==undefined).map(([k,v])=><div key={k} className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-500">{k}</div><div className="font-semibold break-words">{String(v)}</div></div>)}</div></section><section className="card overflow-hidden"><div className="p-5 border-b font-bold">ফাইলসমূহ ({files?.length || 0})</div>{!files?.length?<p className="p-5 text-slate-500">কোনো ফাইল পাওয়া যায়নি।</p>:<div className="divide-y">{files.map(file=><div key={file.id} className="p-4 flex flex-wrap justify-between items-center gap-3"><div className="min-w-0"><div className="font-semibold break-all">{file.original_name}</div><div className="text-xs text-slate-500">{(Number(file.size_bytes)/1024/1024).toFixed(2)} MB · Drive {file.drive_file_id?"সংরক্ষিত":"নেই"}</div></div>{file.drive_file_id?<a className="btn btn-primary" href={`/api/admin/orders/${id}/files/${file.id}`}>Download</a>:<span className="text-xs text-amber-700">Drive backup নেই</span>}</div>)}</div>}</section><section className="card p-5 mt-4"><h2 className="font-bold mb-2">Backup Status</h2><p className="text-sm">Google Drive: {order.drive_backup_status} · Telegram: {order.telegram_backup_status}</p>{order.backup_error&&<p className="text-sm text-amber-700 mt-2 break-words">{order.backup_error}</p>}</section></div></main>;
}
