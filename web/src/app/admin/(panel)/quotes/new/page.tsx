import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/auth";
import QuoteForm from "../QuoteForm";

export const metadata: Metadata = { title: "Add quote" };

// Admin data, per request (see the panel layout)
export const instant = false;

export default async function NewQuotePage() {
  await requireAdminPage();
  return (
    <>
      <Link
        href="/admin/quotes"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 font-sans text-sm text-gold-deep hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> All quotes
      </Link>
      <PageTitle>Add a quote</PageTitle>
      <QuoteForm />
    </>
  );
}
