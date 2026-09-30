# Electrician Demo — Plan & Notes (2026-09-30)

> **Goal:** show CurrentHire to electricians, contractors and electrical employees (US) in two
> days, with nothing about farming, wellness or Mykywa, and pitch features that excite them.

## Owner decisions (2026-09-30)
- Plan display names: **Free / Pro / Business / Enterprise** (ids and prices unchanged)
- Role **Farmer → Member**
- Old content **hidden, not deleted**; electrician demo content added for review
- Feature ideas for electricians: yes (below)

## What changed
**Code (PR #162):**
- Agriculture pack switch: off by default, Branding → Industry Packs
- Neutral wording everywhere, and the brand name instead of "Premium Select Naturals"
- Hidden-content support for posts, library documents and past rooms
- Shop filters come from the shop's own categories

**Live data (backed up first):**
- Hidden: 4 courses, 66 library documents, 4 products, 4 shop categories, 1 topic, 14 posts,
  32 old test rooms
- Shop text, footer and plan name ("Business") updated; the shop banner photo removed
- "Farmer" role retired ("Member" exists)
- Added: 5 topics, 3 courses and 4 welcome posts (posted from the owner's account, marked
  `demo: true`)

**Undo (restores every original document and removes the demo content):**
```
# from the repo root (needs local ADC: gcloud auth application-default login)
NODE_PATH=./node_modules node docs/library/2026-09-30_Electrician_Demo/demo-switch.js --restore
NODE_PATH=./node_modules node docs/library/2026-09-30_Electrician_Demo/demo-rooms.js --restore
```
Note: restoring puts back the original shop text and banner photo too.

Extras added later the same day (posts with video/PDF/link, a YouTube course, library PDFs, shop products):
```
NODE_PATH=./node_modules node docs/library/2026-09-30_Electrician_Demo/demo-extras.js --restore
```
Backups live in Firestore `_backups/demo-switch-2026-09-30` and
`_backups/demo-switch-rooms-2026-09-30` (server-only).

## Before the demo (owner)
- [ ] Merge PR #162 (code) so hidden posts, library and rooms stay hidden, and the new names
      show on the live site
- [ ] Review the 4 welcome posts (they're posted from your account; edit or delete freely)
- [ ] Decide on "Member of the Week": it shows a real member from the old community (Kerri
      Rivera, "D. HOM")
- [ ] The Investors Hub still names "Premium Select Naturals S.A.S." (only the Investor role
      sees it); change it in Investors Admin if needed
- [ ] Shop has no products yet; add 2–3 real items, or skip the shop in the demo

## Feature ideas for electricians (pitch in the demo)
Built mostly from modules that already exist, so each is weeks of work, not months.

| # | Idea | Why electricians care | Built from |
|---|---|---|---|
| 1 | **Job-Site Photo Check**: snap a photo of a panel or install; AI points out visible issues (double-tapped breakers, missing labels or knockouts, clearance) with a "not an inspection" disclaimer | Catches callbacks before the inspector does; a strong "wow" moment | The Pest ID photo-AI flow, re-trained with an electrical prompt |
| 2 | **Toolbox Talks Live**: daily safety briefings in a live room, with a quick quiz and an automatic attendance log | OSHA documentation without paperwork; crews join from the truck | Live Rooms + polls + attendance export |
| 3 | **CE Credits & License Tracker**: courses award continuing-education hours; the app tracks each license's renewal date and reminds | Every licensed electrician must renew, and tracking CE hours is a pain | Academy + certificates + reminders |
| 4 | **Apprentice Hour Logbook**: apprentices log on-the-job hours by work type; the supervisor approves in one tap | Required for journeyman licensing; usually on paper | New small module + roles (Supervisor) |
| 5 | **Ask a Master**: book a paid 1:1 video call with a master electrician for tough troubleshooting | Expert help on demand; income for masters | Video Consultations + credits |
| 6 | **Crew & Job Board**: contractors post jobs and shifts; members apply with a verified-license badge | Fits the "CurrentHire" name; hiring is the pain point | New module, using Members + profiles |
| 7 | **Code Q&A Assistant**: AI answers code questions and points to the article to check, grounded in the company's own notes | Fast answers on site (must not replace the official code book) | AI consultant, repurposed |

**Suggested pitch order:** 1 (the wow), 2 (safety and compliance), 3 (money and licensing),
then ask which one they'd use tomorrow.
