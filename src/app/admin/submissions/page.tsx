import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { StaffSubmissionsPage } from "@/components/staff/submissions-page";

export const metadata: Metadata = { title: "Submissions" };

export default async function AdminSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole(["ADMIN", "MODERATOR"]);
  const params = await searchParams;

  return (
    <StaffSubmissionsPage
      params={params}
      basePath="/admin/submissions"
      eyebrow="Editorial workspace"
      title="Research submissions"
      description="Assess manuscripts, request revisions and record editorial decisions. Every action is logged and notified by email."
    />
  );
}
