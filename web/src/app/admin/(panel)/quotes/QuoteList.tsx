"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { SortableArea, SortableItem } from "@/components/admin/Sortable";
import { useToast } from "@/components/admin/Toaster";
import { Badge, buttonClass } from "@/components/admin/ui";
import type { AdminQuote } from "@/lib/admin/types";
import { reorderQuotes } from "../../_actions/quotes";

/** About the first 100 characters, cut at a word */
function preview(text: string, max = 100) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 60 ? cut.lastIndexOf(" ") : max).replace(/[\s,.;:–-]+$/, "")}…`;
}

export default function QuoteList({ initial }: { initial: AdminQuote[] }) {
  const [quotes, setQuotes] = useState(initial);
  const [saving, startSaving] = useTransition();
  const toast = useToast();

  const onReorder = (next: AdminQuote[]) => {
    const previous = quotes;
    setQuotes(next);
    startSaving(async () => {
      const result = await reorderQuotes(next.map((q) => q.id));
      if (result.ok) toast.success("Order saved");
      else {
        setQuotes(previous);
        toast.error(result.error);
      }
    });
  };

  return (
    <div aria-busy={saving} className="flex flex-col gap-2.5">
      <SortableArea items={quotes} onReorder={onReorder}>
        {quotes.map((q) => (
          <SortableItem key={q.id} id={q.id} label={`Move the quote by ${q.role}`} className="rounded-sm border border-line bg-white">
            {(handle) => (
              <div className="flex items-center gap-2 p-2 pr-3 sm:gap-4 sm:pr-4">
                {handle}
                <div className="min-w-0 flex-1 py-1">
                  <p className="font-sans text-[15px] leading-snug text-ink">&ldquo;{preview(q.quote)}&rdquo;</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="font-sans text-[13px] text-muted">{q.role}</span>
                    {q.published ? <Badge tone="green">Visible</Badge> : <Badge tone="grey">Hidden</Badge>}
                  </div>
                </div>
                <Link href={`/admin/quotes/${q.id}`} className={buttonClass("secondary", "shrink-0 px-4")}>
                  Edit
                </Link>
              </div>
            )}
          </SortableItem>
        ))}
      </SortableArea>
    </div>
  );
}
