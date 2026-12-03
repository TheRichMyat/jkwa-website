import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/auth";
import { getAdminQuote } from "@/lib/admin/queries";
import QuoteForm from "../QuoteForm";

export const metadata: Metadata = { title: "Edit quote" };

// Admin data, per request (see the panel layout)
export const instant = false;

export default async function EditQuotePage({ params }: PageProps<"/admin/quotes/[id]">) {
  const { id } = await params;
  const supabase = await requireAdminPage();
  const quote = await getAdminQuote(supabase, id);
  if (!quote) notFound();

  return (
    <>
      <Link
        href="/admin/quotes"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 font-sans text-sm text-gold-deep hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> All quotes
      </Link>
      <PageTitle>Edit quote</PageTitle>
      {/* Keyed so a different quote (or a fresh load) never keeps old form state */}
      <QuoteForm key={quote.id} quote={quote} />
    </>
  );
}
