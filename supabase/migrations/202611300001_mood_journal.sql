create table public.mood_entries (
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  mood smallint not null check (mood between 1 and 9),
  notes text not null default '',
  primary key (user_id, entry_date)
);

alter table public.mood_entries enable row level security;
revoke all on public.mood_entries from public, anon, authenticated;
grant select, insert, update, delete on public.mood_entries to authenticated;
create policy own_entries on public.mood_entries to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
