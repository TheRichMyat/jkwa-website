import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonClass, PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/auth";
import { getAdminQuotes } from "@/lib/admin/queries";
import QuoteList from "./QuoteList";

export const metadata: Metadata = { title: "Designer Quotes" };

// Admin data, per request (see the panel layout)
export const instant = false;

export default async function QuotesAdminPage() {
  const supabase = await requireAdminPage();
  const quotes = await getAdminQuotes(supabase);
  const visible = quotes.filter((q) => q.published).length;

  return (
    <>
      <PageTitle
        actions={
          <Link href="/admin/quotes/new" className={buttonClass("primary")}>
            <Plus aria-hidden className="size-4" /> Add quote
          </Link>
        }
      >
        Designer Quotes
      </PageTitle>
      {quotes.length === 0 ? (
        <p className="rounded-sm border border-dashed border-line bg-white p-8 text-center font-sans text-body">
          No quotes yet. While there are none, the &ldquo;Our Designers&rdquo; section is hidden on the
          website.
        </p>
      ) : (
        <>
          <p className="mb-4 font-sans text-sm text-muted">
            These are the quotes in the &ldquo;Our Designers&rdquo; section of the home page. Drag the
            handle to change the order. It saves automatically.
          </p>
          {visible === 0 && (
            <p role="status" className="mb-4 rounded-sm border border-amber-200 bg-amber-50 p-4 font-sans text-sm text-amber-800">
              All quotes are hidden, so the &ldquo;Our Designers&rdquo; section is not shown on the website.
            </p>
          )}
          <QuoteList initial={quotes} />
        </>
      )}
    </>
  );
}
