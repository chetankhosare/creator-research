import type { Metadata } from "next";
import { requireModerator } from "@/lib/auth";
import { PublicationQueue } from "@/components/staff/publication-queue";

export const metadata: Metadata = { title: "Publication Management" };

export default async function ModeratorPublicationPage() {
  await requireModerator();
  return <PublicationQueue basePath="/moderator/publication" eyebrow="Moderation workspace" />;
}
