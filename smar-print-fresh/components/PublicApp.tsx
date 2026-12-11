"use client";
import { useEffect, useState } from "react";
import { UploadCloud, Image as ImageIcon, FileText, FlaskConical, Files, X, Eye } from "lucide-react";
import { makePhotoPdf } from "@/lib/documents";

type Category = "photo" | "assignment" | "lab" | "other";
const categories = [
  { id:"photo" as Category, title:"ছবি প্রিন্ট", desc:"একাধিক ছবি A4 পেজে সাজিয়ে দিন", icon:ImageIcon },
  { id:"assignment" as Category, title:"অ্যাসাইনমেন্ট কভার", desc:"তথ্য দিয়ে কভার তৈরি করুন", icon:FileText },
  { id:"lab" as Category, title:"ল্যাব রিপোর্ট", desc:"ল্যাব রিপোর্ট কভার তৈরি করুন", icon:FlaskConical },
  { id:"other" as Category, title:"অন্যান্য ফাইল আপলোড", desc:"যেকোনো প্রয়োজনীয় ফাইল পাঠান", icon:Files }
];
const fields: Record<string,string[]> = {
  assignment:["Department Name","Course Code","Course Title","Assignment Topic","Student Name","Student ID","Section","Semester","Year","Student Department","Course Teacher","Designation","Teacher Department","Submission Date"],
  lab:["Department Name","Course Code","Course Title","Experiment Name","Student Name","Student ID","Section","Semester","Year","Student Department","Course Teacher","Designation","Teacher Department","Submission Date"]
};
export default function PublicApp() {
  const [category,setCategory] = useState<Category>("photo");
  const [name,setName] = useState("");
  const [perPage,setPerPage] = useState("4");
  const [enhance,setEnhance] = useState(true);
  const [crop,setCrop] = useState(false);
  const [form,setForm] = useState<Record<string,string>>({});
  const [files,setFiles] = useState<File[]>([]);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [templates,setTemplates] = useState<{id:string;name:string;category:string}[]>([]);
  const [siteSettings,setSiteSettings] = useState({website_name:"Smar Print",public_title:"কী প্রিন্ট করতে চান?"});
  useEffect(()=>{ fetch("/api/public/templates").then(r=>r.json()).then(d=>setTemplates(d.templates||[])).catch(()=>{}); fetch("/api/public/settings").then(r=>r.json()).then(d=>{if(d.settings)setSiteSettings({website_name:d.settings.website_name,public_title:d.settings.public_title});}).catch(()=>{}); },[]);
  const onFiles = (list: FileList | null) => { if(list) setFiles(old => [...old,...Array.from(list)].slice(0,20)); };
  async function submit() {
    setMessage("");
    if (!name.trim()) return setMessage("আপনার নাম লিখুন।");
    if (!files.length && (category === "photo" || category === "other")) return setMessage("কমপক্ষে একটি ফাইল নির্বাচন করুন।");
    if ((category === "assignment" && !form["Assignment Topic"]?.trim()) || (category === "lab" && !form["Experiment Name"]?.trim())) return setMessage("Assignment Topic অথবা Experiment Name লিখুন।");
    setBusy(true);
    try {
      const body = new FormData();
      body.set("customerName",name);
      body.set("category",category);
      body.set("formData",JSON.stringify({...form, photosPerPage:perPage, enhance}));
      if (category === "photo") {
        const pdfBytes = await makePhotoPdf(files, Number(perPage), 8, crop, enhance);
        body.append("files", new File([new Blob([pdfBytes as BlobPart], { type: "application/pdf" })], "A4-Photo-Sheet.pdf", { type: "application/pdf" }));
        files.forEach(f => body.append("files",f));
      } else {
        files.forEach(f => body.append("files",f));
      }
      const res = await fetch("/api/public/submit",{method:"POST",body});
      const data = await res.json();
      if(!res.ok) throw new Error(data.error || "জমা দেওয়া যায়নি।");
      setMessage(`সফলভাবে জমা হয়েছে। অর্ডার নম্বর: ${data.orderNo}`);
      setName(""); setForm({}); setFiles([]);
    } catch(e) { setMessage(e instanceof Error ? e.message : "সমস্যা হয়েছে।"); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen">
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 py-5 flex items-center justify-between">
        <div><div className="text-2xl font-black tracking-tight text-blue-800">{siteSettings.website_name}</div><div className="text-xs text-slate-500">আপনার প্রিন্ট অর্ডার, এখন অনলাইনে</div></div>
        <a href="/admin" className="text-sm font-semibold text-slate-500 hover:text-blue-700">Admin</a>
      </div>
    </header>
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-7"><h1 className="text-2xl md:text-3xl font-extrabold">{siteSettings.public_title}</h1><p className="text-slate-500 mt-2">ক্যাটাগরি নির্বাচন করে প্রয়োজনীয় তথ্য ও ফাইল জমা দিন।</p></div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {categories.map(c => { const Icon=c.icon; return <button key={c.id} onClick={()=>{setCategory(c.id);setFiles([]);setMessage("");}} className={`card p-4 text-left transition ${category===c.id?"ring-2 ring-blue-600 border-blue-300":""}`}><Icon className="text-blue-700 mb-3" size={25}/><div className="font-bold">{c.title}</div><div className="text-xs text-slate-500 mt-1">{c.desc}</div></button>; })}
      </div>
      <section className="card p-5 md:p-7">
        <h2 className="text-xl font-bold mb-5">{categories.find(c=>c.id===category)?.title}</h2>
        <label className="label">আপনার নাম *</label><input className="field mb-5" value={name} onChange={e=>setName(e.target.value)} placeholder="আপনার পূর্ণ নাম"/>
        {category==="photo" && <div className="grid md:grid-cols-2 gap-4 mb-5">
          <div><label className="label">এক পেইজে কয়টি ছবি থাকবে?</label><select className="field" value={perPage} onChange={e=>setPerPage(e.target.value)}>{[1,2,4,6,8,9,12,16].map(n=><option key={n} value={n}>{n} টি</option>)}</select></div>
          <div><label className="label">ছবির প্রিন্ট এডিট</label><select className="field" value={enhance?"yes":"no"} onChange={e=>setEnhance(e.target.value==="yes")}><option value="yes">হালকা Brightness ও Contrast</option><option value="no">Original (এডিট ছাড়া)</option></select></div><div><label className="label">ছবি Crop</label><select className="field" value={crop?"yes":"no"} onChange={e=>setCrop(e.target.value==="yes")}><option value="no">না, পুরো ছবি দেখান</option><option value="yes">হ্যাঁ, পেজের অনুপাতে Crop</option></select></div>
        </div>}
        {(category==="assignment" || category==="lab") && <div className="grid md:grid-cols-2 gap-4 mb-5">
          {fields[category].map(f=><div key={f}><label className="label">{f}</label><input className="field" value={form[f]||""} onChange={e=>setForm({...form,[f]:e.target.value})} placeholder={f}/></div>)}
          <div><label className="label">টেমপ্লেট</label><select className="field" value={form.template||"default"} onChange={e=>setForm({...form,template:e.target.value})}><option value="default">Default A4 Academic</option>{templates.filter(t=>t.category===category).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        </div>}
        <label className="label">ফাইল আপলোড {category==="assignment"||category==="lab"?"(ঐচ্ছিক অতিরিক্ত ফাইল)":"*"}</label>
        <label className="border-2 border-dashed border-blue-200 rounded-2xl bg-blue-50/60 p-7 flex flex-col items-center text-center cursor-pointer hover:bg-blue-50">
          <UploadCloud className="text-blue-700 mb-2" size={32}/><span className="font-bold">ফাইল নির্বাচন করুন</span><span className="text-xs text-slate-500 mt-1">একসাথে একাধিক ছবি বা ডকুমেন্ট নির্বাচন করতে পারবেন</span>
          <input type="file" multiple accept={category==="photo"?"image/jpeg,image/png":".pdf,.doc,.docx,.jpg,.jpeg,.png"} className="hidden" onChange={e=>onFiles(e.target.files)}/>
        </label>
        {files.length>0 && <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">{files.map((f,i)=><div key={`${f.name}-${i}`} className="relative rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">{category==="photo"?<img src={URL.createObjectURL(f)} alt={f.name} className="w-full aspect-square object-cover"/>:<div className="w-full aspect-square flex items-center justify-center text-blue-700"><FileText size={36}/></div>}<div className="p-2"><div className="text-xs font-semibold truncate">{f.name}</div><div className="text-[11px] text-slate-400">{(f.size/1024/1024).toFixed(2)} MB</div></div><button aria-label="Remove file" className="absolute top-2 right-2 rounded-full bg-white shadow p-1 text-red-600" onClick={()=>setFiles(files.filter((_,j)=>j!==i))}><X size={15}/></button></div>)}</div>}
        {message && <div className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{message}</div>}
        <button disabled={busy} onClick={submit} className="btn btn-primary w-full mt-6 disabled:opacity-50">{busy?"জমা হচ্ছে...":"অর্ডার জমা দিন"}</button>
        <p className="text-xs text-slate-400 text-center mt-3">ছবি A4 PDF-এ সাজানো হবে। Assignment ও Lab Report-এর কভার A4 Word ও PDF ফরম্যাটে স্বয়ংক্রিয়ভাবে তৈরি হবে।</p>
      </section>
    </div>
    <footer className="text-center text-xs text-slate-400 py-8">© {new Date().getFullYear()} {siteSettings.website_name}</footer>
  </main>;
}