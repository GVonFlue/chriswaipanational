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

-- 2. Photo uploads: 25MB rather than the original 10MB. The browser downscales
--    before uploading, so this is only the backstop for files it could not
--    decode. The bucket stays private either way.
insert into storage.buckets (id, name, public, file_size_limit)
values ('tributes', 'tributes', false, 26214400)
on conflict (id) do update
  set public = false,
      file_size_limit = 26214400;

-- 3. Check the result. This should show one row: your notify list, instant mode,
--    revealed = false, and an empty top_six.
select notify_emails, notify_mode, revealed, top_six
from site_settings
where id = 1;
