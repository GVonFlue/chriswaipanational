# GO LIVE

Written to be followed on a phone. Every step names the exact screen, the exact
button, and the exact value to paste. Do them in this order — later steps need
values produced by earlier ones.

Set aside about an hour. You can stop after any numbered step and pick it up
later.

Keep a note open. You will collect seven values along the way, and step 9 pastes
all of them into Vercel at once.

---

## 1. Put the code on GitHub

1. Open **github.com** and sign in.
2. Tap the **+** at the top right, then **New repository**.
3. Repository name: `chriswaipanational`
4. Set it to **Private**.
5. Do not add a README, a .gitignore, or a licence. The repo already has them.
6. Tap **Create repository**.
7. On the next screen, under *…or push an existing repository from the command
   line*, tap the copy icon. From a computer with the project folder, run those
   three lines. If you only have the zip, use **uploading an existing file** on
   that same screen and drag the whole folder in.

---

## 2. Create the Supabase project

1. Open **supabase.com/dashboard** and sign in.
2. Tap **New project**.
3. Name: `chriswaipanational`
4. Database password: tap **Generate a password** and save it in your note. You
   will not need it for this checklist, but you will want it one day.
5. Region: **East US (North Virginia)** is closest to Wichita traffic on Vercel's
   default region.
6. Tap **Create new project**, then wait. It takes about two minutes.

---

## 3. Run the migration

1. In the Supabase left sidebar, tap **SQL Editor**.
2. Tap **New query**.
3. Open `MIGRATION.sql` from the repo, select all, copy.
4. Paste it into the editor.
5. Tap **Run**.
6. You want to see **Success. No rows returned**. If you see an error, stop and
   send it to whoever built this rather than guessing.

That one file created both tables, all the security policies, and the storage
bucket. There is nothing else to click in the database.

---

## 4. Confirm the storage bucket is private

1. Left sidebar, tap **Storage**.
2. You should see a bucket named **tributes**.
3. Tap it, then tap the **⋯** menu, then **Edit bucket**.
4. Confirm **Public bucket** is **off**.
5. Confirm **File size limit** reads **25 MB**. The migration sets this, so it
   should already be right. If you are editing it by hand, 25 is the number.

This matters. If that bucket is public, every held and rejected photo becomes
readable by anyone with the URL, including ones your moderation deliberately
kept off the page.

---

## 5. Create Ashley's login

1. Left sidebar, tap **Authentication**, then **Users**.
2. Tap **Add user**, then **Create new user**.
3. Email: Ashley's real address.
4. Password: make a strong one and send it to her separately, not in the same
   message as the link.
5. Turn **Auto Confirm User** **on**. Without this she cannot sign in.
6. Tap **Create user**.
7. Repeat all of it for Chris, with his real address and a password you keep to
   yourself. That account exists now so it is ready, and it stays unused until
   after the reveal.

---

## 6. Collect the three Supabase values

1. Left sidebar, tap **Project Settings**, then **API**.
2. Copy **Project URL** into your note as `NEXT_PUBLIC_SUPABASE_URL`.
3. Under *Project API keys*, copy **anon public** into your note as
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Copy **service_role** into your note as `SUPABASE_SERVICE_ROLE_KEY`. Tap the
   reveal icon first.

The service_role key can read and delete everything in the project and ignores
every security policy. It goes into Vercel and nowhere else. Never into the repo,
never into a message, never into a browser.

---

## 7. Get the Anthropic API key

1. Open **console.anthropic.com** and sign in.
2. Left sidebar, tap **API keys**.
3. Tap **Create key**. Name it `chriswaipanational`.
4. Copy it into your note as `ANTHROPIC_API_KEY`. You cannot see it again after
   you close the dialog.
5. Tap **Plans & Billing** and make sure there is credit on the account. With no
   credit, moderation fails, and when moderation fails every submission is held
   for manual review rather than published. Nothing breaks, but Ashley approves
   everything by hand.

---

## 8. Deploy the Apps Script

1. Open the spreadsheet:
   **https://docs.google.com/spreadsheets/d/1_mEyZ9B6s-YC6t993czIBuXdWB-kJXe-Rm6qIgGb1KQ/edit**
2. **Delete the sample row.** It is row 2. Right click the row number, then
   **Delete row**. Leave the header row alone.
3. In the menu, tap **Extensions**, then **Apps Script**.
4. Delete whatever is in the editor.
5. Open `APPS_SCRIPT.gs` from the repo, select all, copy, and paste it in.
6. Tap the save icon.
7. Tap **Run** with `testEmail` selected in the function dropdown. Google will
   ask for permission: tap **Review permissions**, choose your account, tap
   **Advanced**, then **Go to (project name)**, then **Allow**. Check your inbox
   for the test message.
8. Change the function dropdown to `installDigestTrigger` and tap **Run**. This
   sets up the 8am Central daily digest.
9. Tap **Deploy**, then **New deployment**.
10. Tap the gear icon next to *Select type* and choose **Web app**.
11. Description: `tribute webhook`
12. Execute as: **Me**
13. Who has access: **Anyone**
14. Tap **Deploy**, then **Authorize access** if asked.
15. Copy the **Web app URL** into your note as `GOOGLE_SHEETS_WEBHOOK_URL`. It
    ends in `/exec`.

> Every time you change the script you must tap **Deploy → Manage deployments →
> edit → New version → Deploy**, or the live URL keeps running the old code.

---

## 9. Import to Vercel and add the environment variables

1. Open **vercel.com** and sign in with GitHub.
2. Tap **Add New**, then **Project**.
3. Find `chriswaipanational` and tap **Import**.
4. Leave Framework Preset as **Next.js**. Leave every build setting alone.
5. Expand **Environment Variables** and add these seven, one at a time. Name on
   the left, value on the right. Apply each to **Production**, **Preview** and
   **Development**.

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | from step 6 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from step 6 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from step 6 |
   | `ANTHROPIC_API_KEY` | from step 7 |
   | `GOOGLE_SHEETS_WEBHOOK_URL` | from step 8 |
   | `IP_HASH_SALT` | any long random string you invent, for example a password manager's 40 character output |
   | `NEXT_PUBLIC_SITE_URL` | `https://chriswaipanational.com` |

6. Tap **Deploy** and wait for it to finish.
7. Tap the preview thumbnail to open the site. The **Demo data** badge in the
   corner should be gone. If it is still there, one of the two
   `NEXT_PUBLIC_SUPABASE_*` values did not save.

---

## 10. Point the domain

1. In Vercel, open the project, then **Settings**, then **Domains**.
2. Type `chriswaipanational.com` and tap **Add**.
3. Choose **Add www and redirect to apex** when it offers.
4. Vercel now shows you the DNS records it wants. Leave that page open.
5. Open **godaddy.com**, sign in, tap **My Products**, find the domain, tap
   **DNS**.
6. Delete any existing **A** record for `@` and any **CNAME** for `www` that
   GoDaddy created by default (usually a parked page).
7. Add an **A** record: Name `@`, Value `76.76.21.21`, TTL 1 hour.
8. Add a **CNAME** record: Name `www`, Value `cname.vercel-dns.com`, TTL 1 hour.
9. Save. Go back to Vercel and wait for both entries to turn green. It is usually
   ten minutes and occasionally a few hours.

Confirm the exact values against the Vercel Domains screen rather than trusting
this page. Vercel changes them from time to time.

---

## 11. Test it end to end, for real

1. On your phone, open **chriswaipanational.com**.
2. Scroll to the form. Write a real short message, put your own email in, and
   attach a photo from your camera roll.
3. Tap **Pin it to the wall**.
4. You should get either *It's on the wall. Thank you.* or *Got it. Ashley is
   taking a look.* Both are correct outcomes.
5. Check your email. The notification should arrive within a minute.
6. Check the spreadsheet. A new row should be there.
7. Go to **chriswaipanational.com/admin** and sign in as Ashley.
8. If your test was held, publish it. If it published itself, find it under
   **The Wall** and delete it permanently, typing the name to confirm.
9. Reload the public page and confirm your test is gone.

If the photo uploaded and appeared, the hardest part of this build is working.

---

## 12. Before you hand it to Ashley

- Drop the real logo files into `public/brand/` as `logo-red.png` and
  `logo-white.png`, replacing the placeholders, and push.
- Drop his cutout portrait in as `public/brand/chris-cutout.png`. Until you do,
  the hero shows a labelled silhouette that says *portrait pending*.
- In `/admin` → **Settings**, put Ashley's and your real addresses in the notify
  list and save.
- Confirm the birthday date reads **August 12 2026** in Settings.
- Send Ashley the admin URL and her password, in two separate messages.

---

## 13. After the party — the reveal

Do not do this before the party.

1. Go to `/admin` → **Settings** → **Reveal**.
2. Tap **Reveal the site**, read the three consequences, enter Chris's email, and
   confirm.

That single switch removes the noindex tag, turns robots.txt from disallow-all
into allow, and adds Chris to the notify list so every new story reaches him
directly from then on.
