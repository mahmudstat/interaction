-- Run once, after schema.sql. All or nothing: if two existing accounts
-- used the same name, this fails and changes nothing.
begin;

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text not null
    check (display_name = trim(display_name) and char_length(display_name) between 1 and 40)
);

create unique index profiles_display_name_unique on public.profiles (lower(display_name));

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert (display_name) on public.profiles to authenticated;

create policy "Anyone can read names" on public.profiles
  for select to anon, authenticated using (true);

create policy "Users claim their own name" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

-- Existing authors keep the name on their latest message.
insert into public.profiles (id, display_name)
  select distinct on (user_id) user_id, trim(author_name)
  from public.messages
  order by user_id, created_at desc;

alter table public.messages
  add constraint messages_profile_fkey foreign key (user_id) references public.profiles (id) on delete cascade,
  drop column author_name;

grant insert (body) on public.messages to authenticated;

commit;
