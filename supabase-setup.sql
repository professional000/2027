create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  note text not null default '',
  mood text not null default '',
  photo_paths text[] not null default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, entry_date)
);

alter table public.diary_entries enable row level security;

create policy "select own diary"
on public.diary_entries for select
to authenticated
using (auth.uid() = user_id);

create policy "insert own diary"
on public.diary_entries for insert
to authenticated
with check (auth.uid() = user_id);

create policy "update own diary"
on public.diary_entries for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "delete own diary"
on public.diary_entries for delete
to authenticated
using (auth.uid() = user_id);
