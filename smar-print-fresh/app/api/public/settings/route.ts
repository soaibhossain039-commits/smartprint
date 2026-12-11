import {NextResponse} from 'next/server';import {supabaseAdmin} from '@/lib/supabase';
export const dynamic='force-dynamic';
export async function GET(){const {data,error}=await supabaseAdmin().from('app_settings').select('website_name,university_name,public_title,max_upload_mb').eq('id',1).single();if(error)return NextResponse.json({error:error.message},{status:500});return NextResponse.json({settings:data});}
