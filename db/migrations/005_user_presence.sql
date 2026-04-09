-- User presence table for persistent last-seen tracking
create table if not exists user_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_seen_at timestamptz not null default now()
);

alter table user_presence enable row level security;

create policy "public can read presence"
on user_presence for select
using (true);

create policy "user can upsert own presence"
on user_presence for insert
with check (auth.uid() = user_id);

create policy "user can update own presence"
on user_presence for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
