-- =============================================================================
-- Atelier JK&WA — FIX-02: Designer Quotes editable in the admin
-- Run AFTER 0001_init.sql (reuses public.set_updated_at() and public.is_admin()).
-- Idempotent: safe to run more than once (Supabase dashboard → SQL Editor).
-- =============================================================================

create table if not exists public.designer_quotes (
  id         uuid primary key default gen_random_uuid(),
  -- Plain text, without quotation marks (the website adds a decorative “)
  quote      text not null check (char_length(quote) between 1 and 600),
  -- e.g. "Interior Stylist"
  role       text not null check (char_length(role) between 1 and 80),
  -- Optional small line under the role, e.g. awards
  note       text check (note is null or char_length(note) <= 160),
  published  bool not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists designer_quotes_published_sort_idx
  on public.designer_quotes (published, sort_order);

drop trigger if exists designer_quotes_set_updated_at on public.designer_quotes;
create trigger designer_quotes_set_updated_at
  before update on public.designer_quotes
  for each row execute function public.set_updated_at();

-- Privileges (RLS below decides which ROWS). The anonymous role can only read.
grant select on public.designer_quotes to anon, authenticated;
revoke insert, update, delete, truncate on public.designer_quotes from anon;
grant insert, update, delete on public.designer_quotes to authenticated;

alter table public.designer_quotes enable row level security;

-- Anyone reads the VISIBLE quotes; admins do everything (incl. hidden ones)
drop policy if exists "designer_quotes: public read published" on public.designer_quotes;
create policy "designer_quotes: public read published" on public.designer_quotes
  for select to anon, authenticated using (published = true);

drop policy if exists "designer_quotes: admin all" on public.designer_quotes;
create policy "designer_quotes: admin all" on public.designer_quotes
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
