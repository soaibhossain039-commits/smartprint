import "server-only";
import { supabaseAdmin } from "@/lib/supabase";

async function getGoogleAccessToken() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    throw new Error("Google Drive is not configured. Add OAuth credentials and refresh token.");
  }
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: GOOGLE_REFRESH_TOKEN, grant_type: "refresh_token"
    })
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error("Google Drive token refresh failed.");
  return data.access_token as string;
}

export async function uploadToDrive(file: File, orderNo: string) {
  const token = await getGoogleAccessToken();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!folderId) throw new Error("GOOGLE_DRIVE_FOLDER_ID is missing.");
  const metadata = { name: file.name, mimeType: file.type || "application/octet-stream", parents: [folderId] };
  const boundary = "smarprint_" + crypto.randomUUID().replaceAll("-", "");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const meta = new TextEncoder().encode(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${metadata.mimeType}\r\n\r\n`);
  const end = new TextEncoder().encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(meta.length + bytes.length + end.length);
  body.set(meta); body.set(bytes, meta.length); body.set(end, meta.length + bytes.length);
  const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": `multipart/related; boundary=${boundary}` },
    body
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.message || "Google Drive upload failed.");
  return result as { id: string; name: string; mimeType: string; size: string };
}

export async function sendToTelegram(file: File, orderNo: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) throw new Error("Telegram is not configured.");
  if (file.size > 50 * 1024 * 1024) throw new Error("Telegram Bot API upload limit is 50 MB.");
  const form = new FormData();
  form.set("chat_id", chatId);
  form.set("caption", `${orderNo} | ${file.name}`);
  form.set("document", file, file.name);
  const response = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: form });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.description || "Telegram backup failed.");
  return { message_id: result.result.message_id, file_id: result.result.document?.file_id };
}

export async function createOrderFolderName(customer: string, orderNo: string) {
  return `${orderNo} - ${customer}`.slice(0, 100);
}

export async function persistSubmissionFile(row: Record<string, unknown>) {
  const { error } = await supabaseAdmin().from("submission_files").insert(row);
  if (error) throw error;
}