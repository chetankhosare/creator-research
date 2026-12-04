import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { PublicationQueue } from "@/components/staff/publication-queue";

export const metadata: Metadata = { title: "Publication Queue" };

export default async function AdminPublicationPage() {
  await requireRole(["ADMIN", "MODERATOR"]);
  return <PublicationQueue basePath="/admin/publication" eyebrow="Editorial workspace" />;
}
