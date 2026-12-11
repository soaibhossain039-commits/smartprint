import { redirect } from "next/navigation";
import { hasAdminPassword } from "@/lib/auth";
import SetupForm from "@/components/admin/SetupForm";
export const dynamic="force-dynamic";
export default async function SetupPage(){if(await hasAdminPassword()) redirect("/admin"); return <SetupForm/>;}