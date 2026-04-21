# How To: Grant Library Access to External Buyers (Magic Drop)

**Who this is for:** App Admins  
**Use case:** You sold a document through an external shop (Shopify, Gumroad, etc.) and need to grant those buyers access inside the app.

---

## Overview

The process has two parts you only do once, and one part you repeat every time you have a new batch of buyers.

```
[One-time] Publish document → set access to "External Purchase"
[Repeating] Export buyers CSV → drop in Magic Drop → Execute Airdrop
```

---

## Part 1 — Publish the Document (One-Time Setup)

> Skip this if the document is already published. Jump to Part 2.

1. Go to **Academy → Library → Studio** in the sidebar.
2. Click **New Document** (or open an existing draft).
3. Fill in the title, description, and upload your PDF.
4. Scroll to the **"Who can access this document?"** section.
5. Select **"External Purchase"** (the 🛒 option).
   - Do NOT set a price — this document is not for sale inside the app.
6. Click **Publish**.

The document now appears in the library. Users without access will see it listed but will see a locked button that says "Available to external buyers."

---

## Part 2 — Grant Access to a New Batch of Buyers

Do this every time you close a sale on your external shop.

### Step 1 — Export your buyer list as CSV

In your external shop (Shopify, Gumroad, Hotmart, etc.), export your buyers as a `.csv` file.

The file needs at minimum one column with the header `email`. Example:

```
email,name,order_id
buyer1@example.com,Maria Lopez,1001
buyer2@example.com,Carlos Smith,1002
buyer3@example.com,Ana Torres,1003
```

> If the file has no header, the app will use the first column automatically.

---

### Step 2 — Open Magic Drop

1. Go to **Admin → Magic Drop** in the sidebar.
2. You will see a 3-step interface.

---

### Step 3 — Select the target document

In **Step 1 "Target Document"**, open the dropdown and select the document you want to unlock for these buyers.

---

### Step 4 — Drop the CSV

In **Step 2 "Drop Buyer List"**, drag your `buyers.csv` file onto the upload area (or click to browse).

The app immediately:
- Parses all emails from the file
- Looks up which emails already have an app account
- Splits them into two groups

---

### Step 5 — Review the preview

**Step 3 "Preview & Execute"** shows two panels:

| Panel | What it means |
|---|---|
| ✅ App Users (green) | These buyers have an account. They will receive access instantly. |
| ⚠️ No Account (amber) | These emails are not registered. They need to create an account first. |

Review the split. If the counts look right, continue.

> For the "No Account" group: send them your app invite link separately so they can register. Once they do, run the airdrop again — they will be picked up next time.

---

### Step 6 — Execute Airdrop

Click **Execute Airdrop (N users)**.

The button shows a spinner while it runs. For large lists (500+) it may take a few seconds — do not close the page.

When complete, you'll see:

> ✅ **N users granted access to "[Document Title]"**

Those users can now open and read the document immediately. No app restart needed on their end — access is live.

---

### Step 7 — Done

Click **New Airdrop** to run another batch, or navigate away.

---

## FAQ

**A buyer says they still can't access the document.**

1. Confirm their email is in the CSV you uploaded.
2. Confirm they are logged in with that exact email address.
3. If their email was in the "No Account" panel, they need to register first, then you re-run the airdrop.

---

**Can I run the airdrop multiple times for the same document?**

Yes. Duplicate entries are safe — the system uses `merge: true` so re-granting access to a user who already has it is a no-op.

---

**What if I upload 1,000+ buyers at once?**

It works. The system automatically splits large lists into chunks of 500 and processes them back-to-back. You'll see the spinner until all chunks are done.

---

**Can I use this for more than one document at a time?**

One document per airdrop session. Click "New Airdrop" and select a different document for the next batch.

---

**What do buyers see before they get access?**

The document appears in the library with a `🛒 External Purchase` badge and a greyed-out "Available to external buyers" button. They cannot open it until the airdrop runs for their email.
