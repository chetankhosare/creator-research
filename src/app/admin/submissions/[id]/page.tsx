import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { PaperReviewWorkspace } from "@/components/staff/paper-review-workspace";

export const metadata: Metadata = { title: "Review submission" };

export default async function AdminSubmissionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole(["ADMIN", "MODERATOR"]);
  const { id } = await params;
  const query = await searchParams;

  return (
    <PaperReviewWorkspace
      paperId={id}
      basePath="/admin/submissions"
      flags={{ started: query.started === "1", error: query.error === "state" }}
    />
  );
}
