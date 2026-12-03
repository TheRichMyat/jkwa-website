// Shapes the admin screens work with (they carry database ids, which the
// public types don't)
import type { ProjectCategory } from "@/lib/data/types";

export type ImageKind = "cover" | "gallery" | "before" | "after";

export interface AdminImage {
  id: string;
  path: string;
  /** Public URL, for thumbnails */
  url: string;
  alt: string;
  width: number;
  height: number;
}

export interface AdminProjectSummary {
  id: string;
  slug: string;
  title: string;
  location: string;
  category: ProjectCategory;
  published: boolean;
  featured: boolean;
  cover: AdminImage | null;
}

export interface AdminProject extends AdminProjectSummary {
  propertyType: string;
  sizeSqft: number | null;
  duration: string;
  scope: string;
  year: number | null;
  storyHeading: string;
  storyBody: string;
  before: AdminImage | null;
  after: AdminImage | null;
  gallery: AdminImage[];
}

/** A designer quote as the admin edits it (FIX-02) */
export interface AdminQuote {
  id: string;
  quote: string;
  role: string;
  /** "" when there is none */
  note: string;
  published: boolean;
}

/** The size we record for an upload, after the browser has compressed it */
export interface UploadedImage {
  path: string;
  width: number;
  height: number;
  alt?: string;
}
