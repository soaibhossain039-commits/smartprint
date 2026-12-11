create extension if not exists pgcrypto;

create table if not exists public.admin_settings (
  id integer primary key default 1 check (id = 1),
  password_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  website_name text not null default 'Smar Print',
  university_name text not null default 'North Western University, Khulna',
  public_title text not null default 'Online Print Submission',
  max_upload_mb integer not null default 25,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;
insert into public.admin_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('assignment','lab')),
  name text not null,
  description text,
  docx_path text,
  is_default boolean not null default false,
  is_active boolean not null default true,
  field_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  order_no text unique not null,
  customer_name text not null,
  category text not null check (category in ('photo','assignment','lab','other')),
  form_data jsonb not null default '{}'::jsonb,
  status text not null default 'New' check (status in ('New','Processing','Completed','Delivered')),
  drive_folder_id text,
  drive_files jsonb not null default '[]'::jsonb,
  telegram_message_ids jsonb not null default '[]'::jsonb,
  drive_backup_status text not null default 'pending',
  telegram_backup_status text not null default 'pending',
  backup_error text,
  created_at timestamptz not null default now()
);

create table if not exists public.submission_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  original_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  drive_file_id text,
  telegram_file_id text,
  created_at timestamptz not null default now()
);

alter table public.admin_settings enable row level security;
alter table public.app_settings enable row level security;
alter table public.templates enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_files enable row level security;

-- No public policies are created. All database access is through server-side
-- Supabase service-role credentials. Never expose that key in browser code.
-- Private bucket used for uploaded DOCX templates. Service-role API access only.
insert into storage.buckets (id, name, public) values ('smar-print-templates', 'smar-print-templates', false) on conflict (id) do nothing;
