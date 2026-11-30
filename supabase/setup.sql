-- WATER LILY: shared reader community
-- Run once in Supabase SQL Editor after creating the project and enabling Anonymous Sign-Ins.
-- This schema intentionally stores no email, real name, phone, age, or location.

create table if not exists public.discussion_messages (
  id uuid primary key default gen_random_uuid(),
  topic_id text not null check (char_length(topic_id) between 1 and 80),
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 24),
  body text not null check (char_length(body) between 1 and 1500),
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists discussion_messages_topic_created_idx
  on public.discussion_messages (topic_id, created_at);

create table if not exists public.reader_answers (
  id uuid primary key default gen_random_uuid(),
  question_id text not null check (char_length(question_id) between 1 and 80),
  user_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 24),
  body text not null check (char_length(body) between 1 and 1500),
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists reader_answers_question_created_idx
  on public.reader_answers (question_id, created_at);

create table if not exists public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id text not null check (char_length(poll_id) between 1 and 80),
  option_index integer not null check (option_index >= 0 and option_index <= 30),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (poll_id, user_id)
);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  target_kind text not null check (target_kind in ('discussion', 'answer')),
  target_id uuid not null,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 300),
  created_at timestamptz not null default now(),
  unique (target_kind, target_id, reporter_id)
);

alter table public.discussion_messages enable row level security;
alter table public.reader_answers enable row level security;
alter table public.poll_votes enable row level security;
alter table public.content_reports enable row level security;

revoke all on public.discussion_messages from anon, authenticated;
revoke all on public.reader_answers from anon, authenticated;
revoke all on public.poll_votes from anon, authenticated;
revoke all on public.content_reports from anon, authenticated;

grant select, insert on public.discussion_messages to authenticated;
grant select, insert on public.reader_answers to authenticated;
grant select, insert, update on public.poll_votes to authenticated;
grant insert on public.content_reports to authenticated;

drop policy if exists "Readers can view visible discussion messages" on public.discussion_messages;
create policy "Readers can view visible discussion messages"
  on public.discussion_messages for select to authenticated
  using (is_visible = true);

drop policy if exists "Anonymous readers can post discussion messages" on public.discussion_messages;
create policy "Anonymous readers can post discussion messages"
  on public.discussion_messages for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') = 'true'
    and is_visible = true
  );

drop policy if exists "Readers can view visible answers" on public.reader_answers;
create policy "Readers can view visible answers"
  on public.reader_answers for select to authenticated
  using (is_visible = true);

drop policy if exists "Anonymous readers can submit answers" on public.reader_answers;
create policy "Anonymous readers can submit answers"
  on public.reader_answers for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') = 'true'
    and is_visible = true
  );

drop policy if exists "Readers can view their own votes" on public.poll_votes;
create policy "Readers can view their own votes"
  on public.poll_votes for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Anonymous readers can vote" on public.poll_votes;
create policy "Anonymous readers can vote"
  on public.poll_votes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') = 'true'
  );

drop policy if exists "Readers can change their own vote" on public.poll_votes;
create policy "Readers can change their own vote"
  on public.poll_votes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') = 'true'
  );

drop policy if exists "Anonymous readers can report content" on public.content_reports;
create policy "Anonymous readers can report content"
  on public.content_reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and (select auth.jwt() ->> 'is_anonymous') = 'true'
  );

-- Aggregate results without exposing individual readers' IDs or votes.
create or replace function public.get_poll_results()
returns table (poll_id text, option_index integer, vote_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select v.poll_id, v.option_index, count(*)::bigint
  from public.poll_votes as v
  group by v.poll_id, v.option_index;
$$;

revoke all on function public.get_poll_results() from public, anon;
grant execute on function public.get_poll_results() to authenticated;

-- Basic anti-flood cooldown: one message per reader every 12 seconds in each section.
create or replace function public.enforce_reader_post_cooldown()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  last_post timestamptz;
begin
  if tg_table_name = 'discussion_messages' then
    select max(created_at) into last_post
    from public.discussion_messages
    where user_id = new.user_id;
  elsif tg_table_name = 'reader_answers' then
    select max(created_at) into last_post
    from public.reader_answers
    where user_id = new.user_id;
  end if;

  if last_post is not null and last_post > now() - interval '12 seconds' then
    raise exception 'Please wait before posting again.';
  end if;
  return new;
end;
$$;

drop trigger if exists discussion_message_cooldown on public.discussion_messages;
create trigger discussion_message_cooldown
  before insert on public.discussion_messages
  for each row execute function public.enforce_reader_post_cooldown();

drop trigger if exists reader_answer_cooldown on public.reader_answers;
create trigger reader_answer_cooldown
  before insert on public.reader_answers
  for each row execute function public.enforce_reader_post_cooldown();

-- Moderation: review reports in the Supabase dashboard. To hide a message:
-- update public.discussion_messages set is_visible = false where id = '...';
-- update public.reader_answers set is_visible = false where id = '...';
