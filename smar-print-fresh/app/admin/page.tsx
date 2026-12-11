import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin, hasAdminPassword } from "@/lib/auth";
import LoginForm from "@/components/admin/LoginForm";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const configured = await hasAdminPassword();
  if (!configured) redirect("/admin/setup");
  if (await isAdmin()) redirect("/admin/dashboard");
  return <LoginForm />;
}