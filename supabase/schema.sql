create table public.messages (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null check (char_length(trim(author_name)) between 1 and 40),
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

-- Visitors may only read; clients cannot set id, user_id or created_at.
revoke all on public.messages from anon, authenticated;
grant select on public.messages to anon, authenticated;
grant insert (author_name, body) on public.messages to authenticated;
grant delete on public.messages to authenticated;

create policy "Anyone can read" on public.messages
  for select to anon, authenticated using (true);

create policy "Users post as themselves" on public.messages
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Users delete their own" on public.messages
  for delete to authenticated using ((select auth.uid()) = user_id);
