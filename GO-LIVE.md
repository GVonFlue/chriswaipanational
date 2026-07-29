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

Supabase reorganised this area in 2025. The Project URL is no longer on the API
Keys page, and there are now two generations of keys. Both generations work with
this app — the key is only ever passed through as an opaque string — so use the
new one.

### The Project URL

It is always `https://<project-ref>.supabase.co`, and the project ref is the
random-looking string already sitting in your browser's address bar:

```
supabase.com/dashboard/project/PROJECT-REF-IS-HERE/settings/api-keys
```

So if the address bar reads `.../project/abcdefghijklmnop/...`, then your value
is `https://abcdefghijklmnop.supabase.co`.

If you would rather read it off a page than build it: left sidebar, under
**INTEGRATIONS**, tap **Data API**. It is at the top as **Project URL**.

Save it in your note as `NEXT_PUBLIC_SUPABASE_URL`.

The project ref is not a secret. It is in every request the site makes from the
browser, by design.

### The two keys

Stay on the **Publishable and secret API keys** tab. Ignore *Legacy anon,
service_role API keys* — those still work, but Supabase is phasing them out and
there is no reason to start on the old ones.

1. Under **Publishable key**, copy the `sb_publishable_…` value. Save it as
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Scroll to **Secret keys**. If one already exists, tap the **⋯** menu and
   **Reveal**, then copy it. If the list is empty, tap **New secret key**, name
   it `chriswaipanational`, create it, and copy the `sb_secret_…` value
   immediately — you cannot see it again after closing the dialog.
   Save it as `SUPABASE_SERVICE_ROLE_KEY`.

The variable names stay exactly as written above even though the keys are no
longer literally called anon and service_role. They are just names the code looks
for; renaming them would break the build.

### Which key goes where, and why it matters

The publishable key is safe in a browser **because** the migration in step 3
turned on row level security and wrote the policies. Public visitors can read
published tributes and nothing else — not pending ones, not rejected ones, not
email addresses.

The secret key ignores every one of those policies. It can read and delete
everything in the project. It goes into Vercel and nowhere else. Never into the
repo, never into a chat message, never into anything that runs in a browser.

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
5. Expand **Environment Variables** and add these seven. Each one goes in
   **once**, not once per environment.

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | from step 6 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from step 6 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from step 6 |
   | `ANTHROPIC_API_KEY` | from step 7 |
   | `GOOGLE_SHEETS_WEBHOOK_URL` | from step 8 |
   | `IP_HASH_SALT` | any long random string you invent, for example a password manager's 40 character output |
   | `NEXT_PUBLIC_SITE_URL` | `https://chriswaipanational.com`, or your `.vercel.app` URL if you have not bought the domain yet — see below |

   **Environments:** leave the dropdown on its default, **Production and
   Preview**. Do not add anything three times.

   *Production* is the live site. *Preview* is the temporary copy Vercel builds
   whenever you push a change, so you can check something before it goes live —
   worth having, because without these values a preview silently falls back to
   demo data and looks broken. *Development* only applies if you run the site on
   your own machine through the Vercel CLI, which you are not doing; a local
   `.env.local` file covers that case instead.

   **The fast way to enter them:** click into the **Key** field and paste all
   seven lines at once, in `NAME=value` form, like a `.env` file. Vercel splits
   them into separate rows automatically. If it does not on your browser, fall
   back to entering them one at a time.

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
   SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
   ANTHROPIC_API_KEY=sk-ant-...
   GOOGLE_SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/..../exec
   IP_HASH_SALT=paste-a-long-random-string-here
   NEXT_PUBLIC_SITE_URL=https://chriswaipanational.com
   ```

   `IP_HASH_SALT` is not issued by anyone — you invent it. It is mixed into the
   hash of each submitter's IP address so the database never stores a real one.
   Any long random string works. Set it once and do not change it later, or the
   rate limiter loses track of who has already submitted.

### If you have not bought the domain yet

Deploy anyway. Skip step 10 and come back to it. Vercel gives every project a
free `something.vercel.app` address that works immediately, and the site is fully
functional on it — submissions, moderation, email, the admin panel, all of it.

For this first deploy, put anything in `NEXT_PUBLIC_SITE_URL`. Once the deploy
finishes, Vercel shows you the real `.vercel.app` address at the top of the
project. Go to **Settings → Environment Variables**, change
`NEXT_PUBLIC_SITE_URL` to that address, and redeploy.

That value does one job that matters right now: it builds the **Admin panel**
link at the bottom of every notification email. Point it at a domain you do not
own yet and those links go nowhere, which you will notice during the end to end
test in step 11. Everything else it feeds — the Open Graph tags and the sitemap —
is suppressed until the reveal anyway.

When you do buy the domain, do step 10, then change `NEXT_PUBLIC_SITE_URL` one
last time to `https://chriswaipanational.com` and redeploy. Nothing else changes.

Buy it sooner rather than later regardless: DNS can take a few hours to settle,
and that is not a thing you want to be discovering on the twelfth of August.

6. Tap **Deploy** and wait for it to finish.
7. Tap the preview thumbnail to open the site. The **Demo data** badge in the
   corner should be gone. If it is still there, one of the two
   `NEXT_PUBLIC_SUPABASE_*` values did not save.

---

## 10. Point the domain

**The one rule: use the values Vercel shows you, not the ones written here.**

Vercel used to hand every project the same pair of DNS values. It does not any
more. Newer projects are issued a different IP from their anycast pool, and every
project now gets its *own* CNAME target that looks like
`d1d4fc829fe7bc7c.vercel-dns-017.com`. Vercel's own documentation says to always
use the value shown on your project's domain card, because verification checks for
that exact record — a value copied from a blog post, or from this page, leaves the
domain stuck as invalid with no useful error.

So: the steps below are the shape of the job. The two values come off your screen.

1. In Vercel, open the project → **Settings** → **Domains**.
2. Type `chriswaipanational.com` and click **Add**.
3. When it offers to add `www` and redirect it to the apex, say yes.
4. Vercel now shows a card per entry with the exact records it wants. **Leave that
   tab open** — you are about to copy from it.
5. In another tab, open your registrar and find the DNS management screen for the
   domain.
6. **Delete the records that will conflict:** any existing **A** record on `@`, and
   any existing **CNAME** on `www`. Registrars create these by default to point at
   a parked page. Leave **MX** and **TXT** records alone — those are email and
   domain verification, and nothing here touches them.
7. Add an **A** record. Host `@`, Value: *the IP on the Vercel card*. TTL 10
   minutes or 1 hour.
8. Add a **CNAME** record. Host `www`, Value: *the unique target on the Vercel
   card*. TTL the same.
9. Save, go back to Vercel, and wait for both to turn green. Usually a few
   minutes; occasionally a few hours. The SSL certificate issues itself once
   verification passes — you do not do anything for that.

### Registrar quirks that cause most failures

- **Cloudflare:** set both records to **DNS only** (grey cloud, not orange). A
  proxied record breaks Vercel's verification and can produce an endless redirect
  loop that looks like the site is down.
- **GoDaddy:** ships a parked **A** record *and* a `www` **CNAME**. Both have to
  go. If there is a **Forwarding** rule set on the domain, remove that too — it
  overrides the records.
- **Some registrars** will not accept `@` as a host name. Leave the field blank, or
  type the domain itself, whichever it accepts.
- Never put an **A** and a **CNAME** on the same name. That is invalid and the
  registrar may accept it silently.

### Nameservers instead — the alternative

Vercel will also give you nameservers and manage DNS for you. For a domain like
this one, bought fresh with no email on it, that is slightly simpler to live with.
The catch is that it moves **all** DNS for the domain to Vercel, so anything you
later want — email in particular — has to be recreated there. Records-only, as
above, is the lower-risk option and is easy to undo.

### After it turns green — three things people forget

1. **Update `NEXT_PUBLIC_SITE_URL`** to `https://chriswaipanational.com` in
   Vercel → Settings → Environment Variables, **and then redeploy.** Environment
   variables do not take effect until a new deployment. This value builds the
   **Admin panel** link at the bottom of every notification email; left pointing at
   the old `.vercel.app` address, those links go to the wrong place.
2. **Tell Supabase about the new address.** Supabase → **Authentication** → **URL
   Configuration**: set the Site URL and add the domain to the redirect allowlist.
   Signing in is email and password, which does not use a redirect, so nothing
   breaks today — but a password reset later would fail without this.
3. **Run the end-to-end test again on the real domain** (step 11). Test the
   submission, the email, the spreadsheet row and the admin sign-in at
   `chriswaipanational.com`, not at the `.vercel.app` address.

Both addresses keep working, by the way. The `.vercel.app` URL does not stop
resolving when you add the domain.

### What pointing the domain does *not* do

It does not reveal anything. Every page still carries `noindex`, `robots.txt` is
still disallow-all, and Chris is still not on the notify list. The site is simply
reachable at a nicer address. The reveal is a separate, deliberate switch in the
admin panel — step 13.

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
