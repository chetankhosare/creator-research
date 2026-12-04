import type { Metadata } from "next";
import { requireModerator } from "@/lib/auth";
import { PaperReviewWorkspace } from "@/components/staff/paper-review-workspace";

export const metadata: Metadata = { title: "Submission record" };

export default async function ModeratorSubmissionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireModerator();
  const { id } = await params;
  const query = await searchParams;

  return (
    <PaperReviewWorkspace
      paperId={id}
      basePath="/moderator/submissions"
      flags={{ started: query.started === "1", error: query.error === "state" }}
    />
  );
}
