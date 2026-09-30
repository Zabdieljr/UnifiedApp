# Beza 2.0 — Vision

> **One sentence:** Beza 2.0 lets any brand launch its own community, live events, courses and
> store under its own name, in a day, on a platform secure enough to trust with its members and
> its money.

## 1. Where we are (honest snapshot, 2026-09-29)
- **The foundation is now solid.** Every server action checks who is calling, the database rules
  are locked down and tested, there are no critical vulnerabilities, rate limits and App Check are
  in place, and every change is checked automatically before it ships.
- **The product is broad but young.** There are 39 feature areas in the app. The live brand
  (CurrentHire) has 6 users, 14 posts, 32 rooms, 4 courses, 66 library documents, 4 products and
  0 orders. That's good news: we can still reshape the product without disrupting a big audience.
- **White-label today:** a brand can change colors, logo, fonts, wording ("terminology"), footer
  and login page. It can't switch features on or off for the whole brand. Farming features
  (moon phase, pests, pest ID) appear for every brand.
- **Each extra brand is a fork.** Mykywa runs from its own frozen branch with its own settings.
  Every fork drifts further from the main app, and fixes have to be copied by hand. This doesn't
  scale past two or three brands.

## 2. Who it's for
| | Who | What they want | The promise |
|---|---|---|---|
| **Brand owner** (pays us) | A company, coach, association or creator with an audience | Their own branded app without hiring developers | "Your app, live this week, with your name on it." |
| **Members** (the brand's users) | People who join a brand's community | A place to connect, learn live and buy what they trust | "Everything this community offers, in one place that feels like theirs." |

## 3. Principles
- **Jobs (product):** fewer things, done brilliantly. Every screen has one clear job. Cut before
  adding.
- **Musk (vision):** design for 100 brands, not 2. Anything done by hand twice gets automated.
- **Pentagon (security):** every action verified, every rule tested, secrets never in code, bots
  blocked, nothing ships unchecked.

## 4. The five big moves

### Move 1: One codebase, every brand is configuration (the "Brand Kit")
No more forks. A brand is a settings document, not a branch.
- **Module switches:** each brand turns whole features on or off (Shop off, Academy on…). This
  sits on top of role permissions.
- **Vertical packs:** industry-specific features ship as optional packs: an Agriculture pack
  (moon phase, pests, pest ID, AI farming advisor), later Coaching, Wellness and Hiring packs.
  CurrentHire stops seeing farming screens; Mykywa gets exactly its set.
- **Brand Kit screen:** one place for the brand admin to set identity, colors, wording, modules,
  packs, legal text and domain, with a live preview.
- **Mykywa moves back onto the main app** as a configured brand, and the fork is retired.

### Move 2: A simpler app (39 areas become 6 pillars)
Members see six clear destinations. Staff tools live in one Studio.

| Pillar | What it combines today |
|---|---|
| **Home** | dashboard, notifications, bookmarks, discover |
| **Community** | feed, members, messages, reports |
| **Live** | rooms, live streams, experts and consultations (booking, video calls, availability) |
| **Learn** | academy, library, topics and contents, AI assistant (consultant + summary) |
| **Shop** | store, orders, credits, subscription and pricing |
| **Studio** (staff) | users and roles, Brand Kit, analytics and creator tools, CRM, support, legal, investors, media, sponsors |

Nothing is deleted in a rush. Screens are merged one at a time, with automated tests guarding
each step.

### Move 3: The Live → Learn loop (the "wow" that sells it)
Most platforms keep live events and courses separate. Ours connects them:
1. A host runs a **Live Room** (audio or video, stage, polls, whiteboard: all built already).
2. When it ends, AI produces a **recap**: a summary, key moments, the questions asked and the
   resources shared.
3. With one click the recap becomes an **Academy lesson** or a paid replay.
4. Members who missed it get a personal **"what you missed"** digest.

Every live event becomes lasting content. Brands get a course catalog without extra work.

### Move 4: One membership, one checkout
- One membership with tiers per brand (Free, Member, VIP…) that unlocks rooms, courses, library
  and discounts. Stripe handles all of it.
- One checkout for everything: subscriptions, courses, library documents, products and paid
  rooms.
- Purchases unlock content through **entitlements on the server**, not through shareable links.
  This also closes today's paid-PDF loophole.
- A brand revenue dashboard: members, revenue and churn at a glance.

### Move 5: Launch a brand in a day
- A launch script creates the brand's space, default roles, legal pages and sample content, and
  connects the domain.
- A first-run wizard guides the brand owner: name, logo, colors, modules, first room, first
  course.
- Staging runs every change against fake brands before it reaches real ones.

### Mobile: installable web app first (owner decision, 2026-09-30)
- Every brand's web app becomes **installable on phones**: an icon on the home screen, full
  screen, push notifications and offline basics. One build serves every brand, with no app store
  accounts or reviews.
- **Native mobile comes later.** The owner is actively building a Flutter app on the same
  stack (reviewed in `docs/library/2026-09-30_Mykywa_Mobile_Review/review.md`). It will
  eventually **merge with this web app** as the shared "Beza mobile" app on the same backend.
  Until then, web work stays the focus.
- **Mykywa today lives in three places** (the Flutter app, the web fork branch, and separate
  Firebase projects). It moves onto the platform as a brand (Move 1), and the forks retire.

## 5. The "wow" moments per priority area
**Community & members**
- A feed that opens with "3 things you missed" (AI digest) instead of an endless scroll.
- Spaces: sub-groups by interest or region inside a brand.
- Profiles that show what a member has learned, hosted and contributed.

**Live Rooms & streams**
- Go live in one tap from anywhere, with a shareable link that works for guests.
- Automatic recap, clips and lesson (Move 3).
- Ticketed and members-only rooms through the one checkout.

**Academy & library**
- Courses built from live sessions.
- Progress, streaks and certificates with the brand's name on them.
- Library documents delivered securely after purchase, with in-app reading.

**Shop & subscriptions**
- One membership that bundles everything (Move 4).
- One-page checkout, including for members on their phones.
- Bundles: "Course + product + VIP room".

## 6. Build order
Each phase ships in small PRs, with automated tests and the owner's merge.

| Phase | What | Why now | "Done" means |
|---|---|---|---|
| **A. Finish the foundation** | Key rotation, private-data fixes, staging environment, App Check enforcement | No brand should be sold on a leaky base | Zero open security items; staging live |
| **B. Brand Kit** | Module switches, vertical packs, Brand Kit screen, Mykywa back onto the main app | Makes the product sellable to a second brand | A new brand can be configured without a developer; no forks left |
| **C. Six pillars** | Navigation and screen merges | First impression: simple, not overwhelming | Members see 6 destinations; tests pass throughout |
| **D. Live → Learn loop** | Room recap, lesson from recap, "what you missed" digest | The signature feature brands will buy for | One live room becomes a lesson in one click |
| **E. One membership & checkout** | Tiers, entitlements, unified checkout, revenue dashboard | Turns members into revenue | First real paid order through the new checkout |
| **F. Launch in a day** | Launch script, first-run wizard | Scale to many brands | A new brand live in under a day |

## 7. How we'll measure it
- **Brands:** time to launch a new brand (goal: under 1 day), number of live brands.
- **Members:** weekly active members per brand, and how many attend a live room or finish a lesson.
- **Money:** paying members per brand, revenue per brand, churn.
- **Quality:** zero critical security findings; every release passes the automated suite.

## 8. Decisions
**Locked with the owner (2026-09-29):**
1. **Target customers (after agriculture): all four:** hiring & careers, associations & groups,
   coaches & creators, wellness & health. The Brand Kit therefore needs a pack per vertical, and
   the core pillars must stay industry-neutral.
2. **Business model: monthly fee per brand + a revenue share** on what brands sell through the
   app. Move 4's checkout must record which brand each sale belongs to, and the platform's share.
3. **CurrentHire: the flagship demo brand.** We can build and demo new features on it first.
4. **First build after the foundation: the Brand Kit** (Move 1).

**Still open (asked before the relevant phase):**
5. **Brand isolation:** one Firebase project per brand (stronger isolation; the app already works
   this way) or all brands in one shared project (cheaper at scale, more engineering). My
   recommendation: **one project per brand**, fully automated by the launch script.
6. **What to retire:** anything in the 39 areas you know is unused or not worth keeping.
