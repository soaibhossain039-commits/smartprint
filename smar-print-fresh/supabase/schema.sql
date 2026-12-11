create extension if not exists pgcrypto;
create table if not exists public.orders(
 id uuid primary key default gen_random_uuid(),
 customer_name text not null,
 category text not null check(category in ('photo','assignment','lab','other')),
 details jsonb not null default '{}'::jsonb,
 status text not null default 'new' check(status in ('new','processing','ready','completed','cancelled')),
 created_at timestamptz not null default now()
);
create table if not exists public.order_files(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 file_name text not null,storage_path text not null,mime_type text,size bigint,
 created_at timestamptz not null default now()
);
alter table public.orders enable row level security;
alter table public.order_files enable row level security;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('smartprint-orders','smartprint-orders',false,20971520,array['image/jpeg','image/png','image/webp','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict(id) do update set public=false,file_size_limit=20971520;
-- Server uses SUPABASE_SERVICE_ROLE_KEY; never expose it in browser code.
