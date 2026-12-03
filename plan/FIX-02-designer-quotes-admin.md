# FIX-02 — Make the Designer Quotes editable in the admin

**Goal:** the client can add, edit, reorder, hide and delete the **Designer Quotes** on the home page from the admin panel, the same way they manage projects. Today the quotes are fixed in code (`web/src/lib/content/designers.ts`).

Read first: `plan/HANDOFF.md`, `plan/PHASE-6-supabase.md` (schema/RLS/cache-tag patterns), `plan/PHASE-7-admin.md` (admin patterns), and the current `DesignerQuotes` / `QuoteCarousel` components.

Work on `develop`. **Don't change how the quotes section looks.** The owner-approved Phase 2 design stays exactly as it is (Jost 18px, left-aligned, no autoplay, fixed stage height). Only the data source changes, plus a new admin screen.

---

## 1. Database: `supabase/migrations/0002_designer_quotes.sql`
Idempotent, same style as `0001_init.sql`.
```
designer_quotes
  id uuid pk default gen_random_uuid(),
  quote text not null check (char_length(quote) between 1 and 600),
  role text not null check (char_length(role) between 1 and 80),   -- e.g. "Interior Stylist"
  note text check (note is null or char_length(note) <= 160),        -- optional small line, e.g. awards
  published bool not null default true,
  sort_order int not null default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
```
- An `updated_at` trigger.
- An index on `(published, sort_order)`.
- **RLS:** anyone can `select` where `published = true`; admins (`is_admin()`) can do everything.

Print the SQL Editor instructions for the owner and **wait for confirmation** before continuing (same as Phase 6).

## 2. Seed the current 5 quotes
Add to `scripts/seed-supabase.mjs` (idempotent; skip if the table already has rows): insert the 5 quotes from `lib/content/designers.ts`, **with exactly the same text, roles and the note line** on quote 2, at sort_order 1–5. Run `npm run seed`.

## 3. Data layer
- Add the type `DesignerQuote { id, quote, role, note?, sortOrder }`.
- Add the getter `getDesignerQuotes()` in `lib/data/index.ts`: published only, ordered by sort_order, with `"use cache"`, `cacheLife("hours")` and **`cacheTag("designer-quotes")`**.
- If Supabase fails, return the hard-coded list from `designers.ts` as a fallback, so the section never breaks. Keep that file for this purpose only, with a comment saying so.
- Switch `DesignerQuotes` to use the getter.
- **0 published quotes:** hide the whole section, including its top hairline.
- **1 quote:** show it without the arrows or counter.
- The counter adapts ("01 / 07"), and the stage height still reserves the tallest quote **of the current set**.

## 4. Admin screen: `/admin/quotes`
- Add **"Designer Quotes"** to the admin nav (between Hero Slides and Settings) and a count card on the Dashboard.
- **List:** each row shows the first ~100 characters of the quote, the role, and a **Visible / Hidden** badge.
  - Drag to reorder (reuse the dnd-kit setup from Projects). It auto-saves with an "Order saved" toast.
  - An **Add quote** button.
- **Add / edit form** (a page or a dialog; follow whatever Projects/Hero use):
  - **Quote** (required): a textarea that grows, with a live character count out of 600. Helper: "Write it without quotation marks — the website adds them."
  - **Designer role** (required, max 80): e.g. "Interior Stylist".
  - **Small note** (optional, max 160): helper "e.g. awards. Leave empty to hide."
  - **Visible on website** switch.
  - **Save**, **Cancel**, and **Delete** with a confirm dialog ("Delete this quote? This can't be undone.").
- **Text handling:** quotes are plain text. Trim spaces. Strip any surrounding `"` `“ ”` the client pastes, because the design already shows a decorative gold “. No HTML.
- **Server Actions:** same pattern as Phase 7 (`getUser()` + `is_admin()` check, zod validation, RLS). After every save, reorder or delete, call `updateTag("designer-quotes")` so the home page updates immediately.
- Friendly wording, works at 375px, toasts, the unsaved-changes warning: all as in Phase 7.

## 5. Docs
- `plan/ADMIN-GUIDE.md`: add a "Designer Quotes" section.
- `plan/HANDOFF.md`: note that the quotes are now in Supabase (table `designer_quotes`, tag `designer-quotes`), and update "page text is fixed in code" to say the quotes are the exception.

## 6. Check, commit
- The home page looks **identical** to before right after seeding. Compare screenshots at 1440 and 375.
- In the admin:
  - edit a quote's text → the home page updates without a redeploy
  - reorder → the order changes
  - hide one → it disappears and the counter adjusts
  - add a 6th → it appears
  - then restore the original 5
- Test 1 quote and 0 quotes (the section is hidden), then restore.
- **Security:** logged out or a non-admin can't write; the publishable key can read only visible quotes.
- `npm run lint` and `npm run build` pass.
- Commit `Fix-02: designer quotes editable in admin` and push to `develop`. **Wait for the owner to approve before merging to `main`.** The merge costs one production deploy (15 Netlify credits).
- Report: what changed, the SQL step status, test results, screenshots (admin list + edit form at 1440 and 375). Stop any servers you started.
