"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { useToast } from "@/components/admin/Toaster";
import { AdminButton, buttonClass, Field, focusFirstError, inputClass, Section, Switch } from "@/components/admin/ui";
import { useUnsavedChanges } from "@/components/admin/useUnsavedChanges";
import { NOTE_MAX, QUOTE_MAX, ROLE_MAX } from "@/lib/admin/quotes";
import type { AdminQuote } from "@/lib/admin/types";
import { createQuote, deleteQuote, saveQuote } from "../../_actions/quotes";
import AutoGrowTextarea from "../projects/[id]/AutoGrowTextarea";

type Fields = Omit<AdminQuote, "id">;

const EMPTY: Fields = { quote: "", role: "", note: "", published: true };

/** Add a quote (no `quote` prop) or edit one */
export default function QuoteForm({ quote }: { quote?: AdminQuote }) {
  const initial: Fields = quote
    ? { quote: quote.quote, role: quote.role, note: quote.note, published: quote.published }
    : EMPTY;
  const [fields, setFields] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, startSaving] = useTransition();
  const [deleting, setDeleting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const toast = useToast();

  const dirty = JSON.stringify(fields) !== JSON.stringify(saved);
  useUnsavedChanges(dirty);

  const set = (patch: Partial<Fields>) => {
    setFields((f) => ({ ...f, ...patch }));
    setErrors((e) => (Object.keys(e).length ? {} : e));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    startSaving(async () => {
      const result = quote ? await saveQuote(quote.id, fields) : await createQuote(fields);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        focusFirstError();
        toast.error(result.error);
        return;
      }
      setSaved(fields); // nothing left to warn about while leaving
      toast.success(quote ? "Quote saved" : "Quote added");
      router.push("/admin/quotes");
    });
  };

  const onDelete = async () => {
    if (!quote) return;
    setDeleting(true);
    const result = await deleteQuote(quote.id);
    setDeleting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    dialog.current?.close();
    setSaved(fields);
    toast.success("Quote deleted");
    router.push("/admin/quotes");
  };

  return (
    <>
      <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-6">
        <Section title="Quote">
          <div className="flex flex-col gap-5">
            <Field
              label="Quote"
              htmlFor="quote"
              required
              error={errors.quote}
              hint={
                <>
                  Write it without quotation marks — the website adds them.
                  <span className="float-right pl-3 tabular-nums">
                    {fields.quote.length} / {QUOTE_MAX}
                  </span>
                </>
              }
            >
              <AutoGrowTextarea
                id="quote"
                rows={5}
                value={fields.quote}
                maxLength={QUOTE_MAX}
                aria-invalid={Boolean(errors.quote) || undefined}
                onChange={(e) => set({ quote: e.target.value })}
                className={`${inputClass} min-h-32 leading-relaxed`}
              />
            </Field>
            <Field label="Designer role" htmlFor="role" required error={errors.role} hint="e.g. Interior Stylist">
              <input
                id="role"
                value={fields.role}
                maxLength={ROLE_MAX}
                aria-invalid={Boolean(errors.role) || undefined}
                onChange={(e) => set({ role: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Small note" htmlFor="note" error={errors.note} hint="Optional, e.g. awards. Leave empty to hide.">
              <input
                id="note"
                value={fields.note}
                maxLength={NOTE_MAX}
                aria-invalid={Boolean(errors.note) || undefined}
                onChange={(e) => set({ note: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        </Section>

        <Section title="Visibility">
          <Switch
            id="published"
            label="Visible on website"
            description={
              fields.published
                ? "Shown in the “Our Designers” section of the home page."
                : "Hidden: kept here, but not shown on the website."
            }
            checked={fields.published}
            onChange={(published) => set({ published })}
          />
        </Section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
          {quote && (
            <AdminButton variant="ghost" onClick={() => dialog.current?.showModal()} className="text-red-700 hover:text-red-800 sm:mr-auto sm:-ml-5">
              <Trash2 aria-hidden className="size-4" /> Delete quote
            </AdminButton>
          )}
          <div className="flex flex-col-reverse gap-3 sm:ml-auto sm:flex-row">
            <Link href="/admin/quotes" className={buttonClass("secondary")}>
              Cancel
            </Link>
            <AdminButton type="submit" pending={saving} className="sm:px-8">
              {saving ? "Saving…" : quote ? "Save" : "Add quote"}
            </AdminButton>
          </div>
        </div>
      </form>

      {/* Native <dialog>: focus trap and Escape built in */}
      {quote && (
        <dialog
          ref={dialog}
          aria-labelledby="delete-quote-title"
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-sm border border-line bg-paper p-6 shadow-2xl backdrop:bg-ink/50"
        >
          <h2 id="delete-quote-title" className="font-sans text-lg font-medium text-ink">
            Delete this quote? This can&apos;t be undone.
          </h2>
          <p className="mt-2 font-sans text-sm leading-relaxed text-body">
            To keep it but take it off the website, use &ldquo;Visible on website&rdquo; instead.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <AdminButton variant="secondary" onClick={() => dialog.current?.close()} disabled={deleting}>
              Cancel
            </AdminButton>
            <AdminButton variant="danger" onClick={onDelete} pending={deleting}>
              {deleting ? "Deleting…" : "Delete quote"}
            </AdminButton>
          </div>
        </dialog>
      )}
    </>
  );
}
