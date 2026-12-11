import {redirect} from "next/navigation";
import Link from "next/link";
import {isAdmin} from "@/lib/auth";
import PasswordSettings from "@/components/admin/PasswordSettings";
import StorageSettings from "@/components/admin/StorageSettings";
import PublicSettings from "@/components/admin/PublicSettings";
export const dynamic="force-dynamic";
export default async function Settings(){if(!(await isAdmin()))redirect("/admin");return <main className="max-w-4xl mx-auto p-4 md:p-8"><Link href="/admin/dashboard" className="text-blue-700 text-sm">← Dashboard</Link><h1 className="text-3xl font-black mt-4 mb-6">Settings</h1><PasswordSettings/><PublicSettings/><StorageSettings/><section className="card p-5 mt-5"><h2 className="text-lg font-bold mb-2">More Admin Tools</h2><div className="flex flex-wrap gap-2"><Link className="btn btn-secondary" href="/admin/templates">Manage Word Templates</Link><Link className="btn btn-secondary" href="/admin/qr">Generate Customer QR</Link></div></section></main>;}