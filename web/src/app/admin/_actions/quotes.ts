"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { asAdmin, check, row as one, UserError } from "@/lib/admin/action";
import { NOTE_MAX, QUOTE_MAX, ROLE_MAX } from "@/lib/admin/quotes";
import type { ActionResult } from "@/lib/admin/result";

// Designer Quotes (FIX-02). Same pattern as the other admin actions: asAdmin
// checks the caller (getUser + is_admin) and RLS checks again in the database.
// Every change calls updateTag("designer-quotes") so the home page updates at once.

/**
 * Plain text only: HTML tags removed, line breaks and repeated spaces folded
 * into single spaces (the website shows the quote as one paragraph), and any
 * quotation marks around the whole text removed (the website adds its own).
 */
function plain(value: string) {
  return value
    .replace(/<\/?[a-z!][^>]*>/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripSurroundingQuotes(value: string) {
  return value.replace(/^["“”]+\s*/, "").replace(/\s*["“”]+$/, "").trim();
}

const quoteForm = z.object({
  quote: z
    .string()
    .transform((v) => stripSurroundingQuotes(plain(v)))
    .pipe(
      z
        .string()
        .min(1, "Please enter the quote.")
        .max(QUOTE_MAX, `The quote is too long (${QUOTE_MAX} characters at most).`),
    ),
  role: z
    .string()
    .transform(plain)
    .pipe(
      z
        .string()
        .min(1, "Please enter the designer's role.")
        .max(ROLE_MAX, `The role is too long (${ROLE_MAX} characters at most).`),
    ),
  note: z
    .string()
    .transform(plain)
    .pipe(z.string().max(NOTE_MAX, `The note is too long (${NOTE_MAX} characters at most).`))
    .transform((v) => v || null),
  published: z.boolean(),
});

export type QuoteFormInput = z.input<typeof quoteForm>;

/** What was stored, so the form can show the cleaned-up text */
export interface SavedQuote {
  id: string;
  quote: string;
  role: string;
  note: string;
  published: boolean;
}

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return new UserError("Please check the highlighted fields.", errors);
}

const SELECT = "id, quote, role, note, published";
const toSaved = (r: { id: string; quote: string; role: string; note: string | null; published: boolean }): SavedQuote => ({
  ...r,
  note: r.note ?? "",
});

export async function createQuote(input: QuoteFormInput): Promise<ActionResult<SavedQuote>> {
  return asAdmin("createQuote", async (supabase) => {
    const parsed = quoteForm.safeParse(input);
    if (!parsed.success) throw fieldErrors(parsed.error);

    // New quotes go to the end of the list
    const { data: last } = check(
      await supabase
        .from("designer_quotes")
        .select("sort_order")
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle(),
    );
    const created = one(
      await supabase
        .from("designer_quotes")
        .insert({ ...parsed.data, sort_order: (last?.sort_order ?? 0) + 1 })
        .select(SELECT)
        .single(),
    );
    updateTag("designer-quotes");
    return toSaved(created);
  });
}

export async function saveQuote(quoteId: string, input: QuoteFormInput): Promise<ActionResult<SavedQuote>> {
  return asAdmin("saveQuote", async (supabase) => {
    const id = z.uuid().parse(quoteId);
    const parsed = quoteForm.safeParse(input);
    if (!parsed.success) throw fieldErrors(parsed.error);

    const { data } = check(
      await supabase.from("designer_quotes").update(parsed.data).eq("id", id).select(SELECT).maybeSingle(),
    );
    if (!data) throw new UserError("This quote no longer exists.");
    updateTag("designer-quotes");
    return toSaved(data);
  });
}

export async function deleteQuote(quoteId: string): Promise<ActionResult<undefined>> {
  return asAdmin("deleteQuote", async (supabase) => {
    const id = z.uuid().parse(quoteId);
    check(await supabase.from("designer_quotes").delete().eq("id", id));
    updateTag("designer-quotes");
    return undefined;
  });
}

/** Save the order of the list (= the order on the home page) */
export async function reorderQuotes(ids: string[]): Promise<ActionResult<undefined>> {
  return asAdmin("reorderQuotes", async (supabase) => {
    const list = z.array(z.uuid()).min(1).max(200).parse(ids);
    const results = await Promise.all(
      list.map((id, i) => supabase.from("designer_quotes").update({ sort_order: i + 1 }).eq("id", id)),
    );
    results.forEach(check);
    updateTag("designer-quotes");
    return undefined;
  });
}
