import {cookies} from "next/headers";
import {createHmac,timingSafeEqual} from "crypto";
const COOKIE="smartprint_admin";
function sign(){const secret=process.env.ADMIN_SESSION_SECRET;if(!secret)throw new Error("ADMIN_SESSION_SECRET is missing");return createHmac("sha256",secret).update("smartprint-admin-session").digest("hex");}
export async function isAdmin(){const c=await cookies();const v=c.get(COOKIE)?.value||"";const expected=sign();try{return v.length===expected.length&&timingSafeEqual(Buffer.from(v),Buffer.from(expected));}catch{return false;}}
export function sessionValue(){return sign();}
export const cookieName=COOKIE;
