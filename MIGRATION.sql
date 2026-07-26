-- ============================================================================
-- chriswaipanational.com — complete schema
--
-- Paste this whole file into the Supabase SQL editor and press Run. Once.
-- Everything is guarded with "if not exists" so a second run is harmless.
--
-- What this creates:
--   submissions    every tribute, in every state
--   site_settings  a single row of editable page copy and behaviour
--   RLS policies   public reads published tributes and nothing else
--   tributes       a private storage bucket with pending/ and approved/
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tributes
-- ----------------------------------------------------------------------------

create table if not exists submissions (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  name         text not null,
  email        text not null,
  relationship text,
  type         text not null default 'message'
                 check (type in ('message','photo','video_link')),
  message      text,
  media_path   text,
  video_url    text,
  ai_verdict   text,
  ai_reason    text,
  ai_themes    text[] default '{}',
  ai_raw       jsonb,
  status       text not null default 'pending'
                 check (status in ('pending','published','rejected')),
  published_at timestamptz,
  pinned       boolean not null default false,
  moderated_by text,
  ip_hash      text,
  admin_note   text
);


-- Post type. What the contributor says they are writing: a birthday wish, a
-- story, a favourite memory, a note of gratitude, or a lesson he taught them.
-- Existing rows become 'story', which is the safest default for free text.
alter table submissions
  add column if not exists post_type text not null default 'story';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'submissions_post_type_check'
  ) then
    alter table submissions add constraint submissions_post_type_check
      check (post_type in ('wish','story','memory','gratitude','lesson'));
  end if;
end $$;

create index if not exists submissions_status_idx
  on submissions (status, pinned desc, created_at desc);

-- Backs the rate limiter, which counts one hash over a rolling hour.
create index if not exists submissions_ip_hash_idx
  on submissions (ip_hash, created_at desc);

-- ----------------------------------------------------------------------------
-- Site settings — one row, id 1, always
-- ----------------------------------------------------------------------------

create table if not exists site_settings (
  id             int primary key default 1,
  hero_headline  text,
  hero_subline   text,
  about_body     text,
  birthday_at    timestamptz not null default '2026-08-12T00:00:00-05:00',
  notify_emails  text[] not null default '{}',
  notify_mode    text not null default 'instant'
                   check (notify_mode in ('instant','digest')),
  instant_sent   int not null default 0,
  instant_cap    int not null default 25,
  revealed       boolean not null default false,
  -- Ordered list of submission ids for the Top Six section. An array rather than
  -- a rank column on submissions, because the order is the whole point and
  -- reordering an array is one write instead of six.
  top_six        text[] not null default '{}',
  updated_at     timestamptz default now()
);

insert into site_settings (id) values (1) on conflict (id) do nothing;

-- Safe to run against a database created before the Top Six existed.
alter table site_settings add column if not exists top_six text[] not null default '{}';

-- Seed the editable copy, but only into a row that is still blank, so re-running
-- this file can never overwrite something Ashley has since edited.
update site_settings
set
  hero_headline = coalesce(hero_headline, '50 YEARS. THIS ONE''S A MEMORY.'),
  hero_subline  = coalesce(hero_subline,  'You spent all of them building a movement. Now it''s our turn to talk.'),
  about_body    = coalesce(about_body,    'Chris Waipa has spent almost twenty five years telling people the truth about money, and about twenty of those telling them the mortgage industry could do better. Somewhere in there he was in a rock band, and he never really stopped acting like it. This page exists because a lot of people owe him a story, and he is turning fifty, and that seemed like the moment.')
where id = 1;

-- ----------------------------------------------------------------------------
-- Row level security
-- ----------------------------------------------------------------------------

alter table submissions   enable row level security;
alter table site_settings enable row level security;

-- Public may read published tributes only. Nothing else.
drop policy if exists pub_read_published on submissions;
create policy pub_read_published on submissions
  for select using (status = 'published');

drop policy if exists pub_read_settings on site_settings;
create policy pub_read_settings on site_settings
  for select using (true);

-- No public insert, update or delete. All writes go through server routes
-- using the service role key. Do not add a public insert policy.

-- Signed-in admins get full access.
drop policy if exists admin_all_subs on submissions;
create policy admin_all_subs on submissions
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists admin_all_settings on site_settings;
create policy admin_all_settings on site_settings
  for all using (auth.uid() is not null) with check (auth.uid() is not null);

-- ----------------------------------------------------------------------------
-- Storage
--
-- One private bucket. Uploads land under pending/. On approval the server copies
-- the object to approved/ and deletes the pending copy. Public gallery images are
-- served through server-generated signed URLs with a one hour expiry, regenerated
-- on every server render.
--
-- Never make this bucket public. If you do, every held and rejected photo becomes
-- world readable by URL.
-- ----------------------------------------------------------------------------

-- 25MB. Deliberately generous: the browser downscales photos before uploading,
-- so almost nothing arrives near this. It is the backstop for the files the
-- browser could not decode, usually HEIC on a desktop.
insert into storage.buckets (id, name, public, file_size_limit)
values ('tributes', 'tributes', false, 26214400)
on conflict (id) do update
  set public = false,
      file_size_limit = 26214400;

-- No storage policies are created on purpose. With the bucket private and no
-- policies, only the service role key can read or write it, which is exactly the
-- access model the app is built on: the browser only ever touches storage through
-- a signed URL the server minted for it.
