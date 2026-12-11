import "server-only";
import { cookies } from "next/headers";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";

const COOKIE = "smar_print_admin";
const SESSION_SECONDS = 60 * 60 * 12;

function secret() {
  const value = process.env.ADMIN_SETUP_SECRET;
  if (!value || value.length < 32) throw new Error("ADMIN_SETUP_SECRET must be at least 32 characters.");
  return value;
}
function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}
export async function hasAdminPassword() {
  const db = supabaseAdmin();
  const { data, error } = await db.from("admin_settings").select("password_hash").eq("id", 1).single();
  if (error) throw error;
  return Boolean(data?.password_hash);
}
export async function setupAdminPassword(password: string, setupSecret: string) {
  if (process.env.ADMIN_SETUP_DISABLED === "true") throw new Error("Initial setup is disabled.");
  if (!process.env.ADMIN_SETUP_SECRET || setupSecret !== process.env.ADMIN_SETUP_SECRET) throw new Error("Invalid setup secret.");
  if (password.length < 10) throw new Error("Use at least 10 characters.");
  const db = supabaseAdmin();
  const { data } = await db.from("admin_settings").select("password_hash").eq("id", 1).single();
  if (data?.password_hash) throw new Error("Admin password is already configured.");
  const password_hash = await bcrypt.hash(password, 12);
  const { error } = await db.from("admin_settings").update({ password_hash, updated_at: new Date().toISOString() }).eq("id", 1);
  if (error) throw error;
}
export async function loginAdmin(password: string) {
  const db = supabaseAdmin();
  const { data, error } = await db.from("admin_settings").select("password_hash").eq("id", 1).single();
  if (error || !data?.password_hash) throw new Error("Admin password has not been set.");
  if (!(await bcrypt.compare(password, data.password_hash))) throw new Error("Incorrect password.");
  const token = randomBytes(32).toString("hex");
  const payload = `${token}.${Date.now() + SESSION_SECONDS * 1000}`;
  const value = `${payload}.${sign(payload)}`;
  const jar = await cookies();
  jar.set(COOKIE, value, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "strict", path: "/", maxAge: SESSION_SECONDS
  });
}
export async function isAdmin() {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expected = sign(payload);
  const a = Buffer.from(parts[2]);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  return Number(parts[1]) > Date.now();
}
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}
export async function logoutAdmin() {
  const jar = await cookies();
  jar.delete(COOKIE);
}