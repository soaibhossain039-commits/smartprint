import {redirect} from "next/navigation";import {isAdmin} from "@/lib/session";import Login from "./ui";
export default async function Admin(){if(await isAdmin())redirect("/admin/orders");return <Login/>}
