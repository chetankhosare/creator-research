"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PaperStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { appUrl, requireStaff } from "@/lib/auth";
import { reviewDecisionSchema } from "@/lib/validation";
import { sendTemplateEmail } from "@/lib/mail";
import { notifyUser } from "@/lib/notify";
import { logAudit } from "@/lib/audit";
import { formatDate } from "@/lib/utils";
import type { ActionState } from "@/lib/action-state";

const REVIEWABLE: PaperStatus[] = ["SUBMITTED", "RESUBMITTED", "UNDER_REVIEW"];

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function commentsBlock(comments: string) {
  if (!comments.trim()) return "";
  return `<p style="margin:0 0 6px 0;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#6b7785;">Reviewer comments</p><p style="margin:0 0 18px 0;background-color:#fbfaf7;border-left:3px solid #1f65a8;padding:12px 16px;">${escapeHtml(
    comments,
  ).replace(/\n/g, "<br />")}</p>`;
}

async function paperForStaff(paperId: string) {
  return prisma.researchPaper.findUnique({
    where: { id: paperId },
    include: { researcher: true, authors: { orderBy: { orderIndex: "asc" } } },
  });
}

function revalidatePaper(paperId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/submissions");
  revalidatePath(`/admin/submissions/${paperId}`);
  revalidatePath("/moderator");
  revalidatePath("/moderator/submissions");
  revalidatePath(`/moderator/submissions/${paperId}`);
  revalidatePath("/moderator/reviews");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/submissions");
  revalidatePath(`/dashboard/submissions/${paperId}`);
}

/** Moves a submitted/resubmitted paper into active editorial review. */
export async function startReviewAction(formData: FormData) {
  const staff = await requireStaff();
  const paperId = String(formData.get("paperId") ?? "");
  const requested = String(formData.get("returnTo") ?? "");
  const base = requested.startsWith("/moderator/") ? "/moderator" : "/admin";

  const paper = await paperForStaff(paperId);
  if (!paper) redirect(`${base}/submissions`);

  if (paper.status !== "SUBMITTED" && paper.status !== "RESUBMITTED") {
    redirect(`${base}/submissions/${paper.id}?error=state`);
  }

  const updated = await prisma.researchPaper.updateMany({
    where: { id: paper.id, status: { in: ["SUBMITTED", "RESUBMITTED"] } },
    data: { status: "UNDER_REVIEW" },
  });

  if (updated.count === 0) {
    redirect(`${base}/submissions/${paper.id}?error=state`);
  }

  await prisma.paperStatusHistory.create({
    data: {
      paperId: paper.id,
      fromStatus: paper.status,
      toStatus: "UNDER_REVIEW",
      changedById: staff.id,
      note: `Editorial review started by ${staff.name}`,
    },
  });

  await logAudit({
    actorId: staff.id,
    action: "paper.review_started",
    entityType: "ResearchPaper",
    entityId: paper.id,
    metadata: { paperId: paper.paperId },
  });

  await notifyUser({
    userId: paper.researcherId,
    kind: "REVIEW",
    title: "Your paper is under editorial review",
    body: `${paper.paperId ?? "Your submission"} is now being assessed by an editorial reviewer.`,
    link: `/dashboard/submissions/${paper.id}`,
  });

  revalidatePaper(paper.id);
  redirect(`${base}/submissions/${paper.id}?started=1`);
}

/** Records an editorial decision and applies the resulting workflow status. */
export async function recordReviewAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const staff = await requireStaff();

  const parsed = reviewDecisionSchema.safeParse({
    paperId: String(formData.get("paperId") ?? ""),
    decision: String(formData.get("decision") ?? ""),
    comments: String(formData.get("comments") ?? ""),
    rejectionReason: String(formData.get("rejectionReason") ?? ""),
    revisionInstructions: String(formData.get("revisionInstructions") ?? ""),
    publicationNotes: String(formData.get("publicationNotes") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the decision details." };
  }

  const data = parsed.data;
  const paper = await paperForStaff(data.paperId);
  if (!paper) return { error: "This submission could not be found." };
  if (!REVIEWABLE.includes(paper.status)) {
    return {
      error:
        "A decision can only be recorded while a paper is submitted, resubmitted or under review.",
    };
  }

  if (data.decision === "REJECT" && !data.rejectionReason) {
    return { error: "Provide a reason for rejection; it is sent to the corresponding author." };
  }
  if (data.decision === "REQUEST_REVISION" && !data.revisionInstructions) {
    return {
      error: "Describe the requested revisions; the instructions are sent to the corresponding author.",
    };
  }

  const toStatus: PaperStatus =
    data.decision === "APPROVE"
      ? "APPROVED"
      : data.decision === "REJECT"
        ? "REJECTED"
        : data.decision === "REQUEST_REVISION"
          ? "REVISION_REQUESTED"
          : paper.status;

  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.researchPaper.findUnique({ where: { id: paper.id } });
    if (!current || !REVIEWABLE.includes(current.status)) {
      return { ok: false as const, error: "This submission has already been decided." };
    }

    await tx.paperReview.create({
      data: {
        paperId: paper.id,
        reviewerId: staff.id,
        decision: data.decision,
        comments: data.comments || null,
        rejectionReason: data.rejectionReason || null,
        revisionInstructions: data.revisionInstructions || null,
        publicationNotes: data.publicationNotes || null,
      },
    });

    if (data.decision !== "COMMENT") {
      await tx.researchPaper.update({
        where: { id: paper.id },
        data: {
          status: toStatus,
          decisionAt: new Date(),
          rejectionReason: data.decision === "REJECT" ? data.rejectionReason || null : null,
          revisionInstructions:
            data.decision === "REQUEST_REVISION" ? data.revisionInstructions || null : null,
        },
      });

      await tx.paperStatusHistory.create({
        data: {
          paperId: paper.id,
          fromStatus: current.status,
          toStatus,
          changedById: staff.id,
          note:
            data.decision === "APPROVE"
              ? "Approved following editorial review"
              : data.decision === "REJECT"
                ? `Rejected: ${data.rejectionReason}`
                : `Revision requested: ${data.revisionInstructions}`,
        },
      });
    }

    return { ok: true as const };
  });

  if (!result.ok) return { error: result.error };

  await logAudit({
    actorId: staff.id,
    action: `paper.review_${data.decision.toLowerCase()}`,
    entityType: "ResearchPaper",
    entityId: paper.id,
    metadata: { paperId: paper.paperId, toStatus },
  });

  const comments = commentsBlock(data.comments || "");
  const paperUrl = appUrl(`/dashboard/submissions/${paper.id}`);
  const paperId = paper.paperId ?? "";
  const paperTitle = paper.title;

  {
    if (data.decision === "APPROVE") {
      await sendTemplateEmail({
        to: paper.researcher.email,
        templateKey: "paper_approved",
        variables: {
          name: paper.researcher.name,
          paperTitle,
          paperId,
          decisionDate: formatDate(new Date()),
          commentsBlock: comments,
          paperUrl,
        },
        userId: paper.researcherId,
        dedupeKey: `paper-approved:${paper.id}:${Date.now()}`,
      });
    } else if (data.decision === "REJECT") {
      await sendTemplateEmail({
        to: paper.researcher.email,
        templateKey: "paper_rejected",
        variables: {
          name: paper.researcher.name,
          paperTitle,
          paperId,
          rejectionReason: data.rejectionReason || "",
          commentsBlock: comments,
          supportUrl: appUrl("/contact"),
        },
        userId: paper.researcherId,
        dedupeKey: `paper-rejected:${paper.id}:${Date.now()}`,
      });
    } else if (data.decision === "REQUEST_REVISION") {
      await sendTemplateEmail({
        to: paper.researcher.email,
        templateKey: "revision_requested",
        variables: {
          name: paper.researcher.name,
          paperTitle,
          paperId,
          revisionInstructions: data.revisionInstructions || "",
          commentsBlock: comments,
          paperUrl,
        },
        userId: paper.researcherId,
        dedupeKey: `revision-requested:${paper.id}:${Date.now()}`,
      });
    }
  }

  if (data.decision !== "COMMENT") {
    const messages = {
      APPROVE: {
        title: "Your paper has been approved",
        body: `${paperId} — ${paperTitle} has been accepted for publication preparation.`,
      },
      REJECT: {
        title: "Editorial decision recorded",
        body: `${paperId} — ${paperTitle} was not accepted for publication.`,
      },
      REQUEST_REVISION: {
        title: "Revision requested for your paper",
        body: `${paperId} — ${paperTitle} requires revisions before a final decision.`,
      },
    } as const;

    const message = messages[data.decision];
    await notifyUser({
      userId: paper.researcherId,
      kind: "REVIEW",
      title: message.title,
      body: message.body,
      link: `/dashboard/submissions/${paper.id}`,
    });
  }

  revalidatePaper(paper.id);

  return {
    success:
      data.decision === "COMMENT"
        ? "Your review comment has been recorded."
        : "The decision has been recorded and the corresponding author notified.",
  };
}
