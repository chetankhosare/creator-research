import type { Metadata } from "next";
import { requireModerator } from "@/lib/auth";
import { StaffSubmissionsPage } from "@/components/staff/submissions-page";

export const metadata: Metadata = { title: "All Submissions" };

export default async function ModeratorSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireModerator();
  const params = await searchParams;

  return (
    <StaffSubmissionsPage
      params={params}
      basePath="/moderator/submissions"
      eyebrow="Moderation workspace"
      title="All submissions"
      description="Every submitted manuscript across the platform, with full review history and file access."
    />
  );
}
