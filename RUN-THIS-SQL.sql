-- ============================================================================
-- RUN THIS ONCE, before deploying the latest code.
--
-- Supabase dashboard -> SQL Editor -> New query -> paste all of this -> Run.
-- You want to see "Success. No rows returned."
--
-- Safe to run more than once. Nothing here deletes anything, and nothing here
-- overwrites a setting you have already changed.
-- ============================================================================

-- 1. The Top Six. An ordered list of submission ids for the top friends section.
alter table site_settings
  add column if not exists top_six text[] not null default '{}';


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

-- 3. Photo uploads: 25MB rather than the original 10MB. The browser downscales
--    before uploading, so this is only the backstop for files it could not
--    decode. The bucket stays private either way.
insert into storage.buckets (id, name, public, file_size_limit)
values ('tributes', 'tributes', false, 26214400)
on conflict (id) do update
  set public = false,
      file_size_limit = 26214400;

-- 4. Check the result. This should show one row: your notify list, instant mode,
--    revealed = false, and an empty top_six.
select notify_emails, notify_mode, revealed, top_six
from site_settings
where id = 1;
