"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireActiveUser, appUrl } from "@/lib/auth";
import { allocatePaperId } from "@/lib/paper-id";
import { deleteStored, storeUpload } from "@/lib/storage";
import { submissionSchema, fieldErrors, firstError } from "@/lib/validation";
import { sendTemplateEmail } from "@/lib/mail";
import { notifyModerators } from "@/lib/notify";
import { logAudit } from "@/lib/audit";
import { formatDate } from "@/lib/utils";
import type { ActionState } from "@/lib/action-state";
import type { PaperFormPayload } from "@/lib/paper-form";

function parsePayload(formData: FormData): PaperFormPayload | null {
  const raw = formData.get("payload");
  if (typeof raw !== "string" || raw.length > 100_000) return null;
  try {
    return JSON.parse(raw) as PaperFormPayload;
  } catch {
    return null;
  }
}

function normalisePayload(payload: PaperFormPayload): PaperFormPayload {
  return {
    ...payload,
    title: (payload.title ?? "").trim(),
    abstract: (payload.abstract ?? "").trim(),
    subject: (payload.subject ?? "").trim() || "General",
    keywords: Array.isArray(payload.keywords)
      ? payload.keywords.map((keyword) => String(keyword).trim()).filter(Boolean)
      : [],
    authors: Array.isArray(payload.authors)
      ? payload.authors.map((author) => ({
          ...author,
          fullName: (author.fullName ?? "").trim(),
          email: (author.email ?? "").trim(),
          institution: (author.institution ?? "").trim(),
          department: (author.department ?? "").trim(),
          country: (author.country ?? "").trim(),
          designation: (author.designation ?? "").trim(),
          isCorresponding: Boolean(author.isCorresponding),
        }))
      : [],
    declarations: payload.declarations ?? {
      original: false,
      copyright: false,
      ethics: false,
      guidelines: false,
      coauthors: false,
    },
  };
}

async function saveDraft(formData: FormData): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = parsePayload(formData);
  if (!parsed) return { error: "The draft data could not be read. Please reload and try again." };

  const payload = normalisePayload(parsed);
  if (payload.title.length < 5) {
    return { error: "Add a paper title before saving a draft.", fieldErrors: { title: "Title is required." } };
  }
  if (!payload.categoryId) {
    return { error: "Select a research category before saving a draft." };
  }
  const category = await prisma.researchCategory.findUnique({ where: { id: payload.categoryId } });
  if (!category || !category.isActive) {
    return { error: "Select a valid research category." };
  }

  const draftId = String(formData.get("draftId") ?? "");
  let paper;
  if (draftId) {
    const existing = await prisma.researchPaper.findUnique({ where: { id: draftId } });
    if (!existing || existing.researcherId !== user.id || existing.status !== "DRAFT") {
      return { error: "This draft is no longer available." };
    }
    paper = await prisma.researchPaper.update({
      where: { id: existing.id },
      data: {
        title: payload.title,
        abstract: payload.abstract,
        keywords: payload.keywords,
        categoryId: payload.categoryId,
        subject: payload.subject,
        researchType: payload.researchType || "Original Research",
        language: payload.language || "English",
      },
    });
    await prisma.paperAuthor.deleteMany({ where: { paperId: paper.id } });
  } else {
    paper = await prisma.researchPaper.create({
      data: {
        researcherId: user.id,
        title: payload.title,
        abstract: payload.abstract,
        keywords: payload.keywords,
        categoryId: payload.categoryId,
        subject: payload.subject,
        researchType: payload.researchType || "Original Research",
        language: payload.language || "English",
        status: "DRAFT",
      },
    });
  }

  if (payload.authors.length > 0) {
    await prisma.paperAuthor.createMany({
      data: payload.authors.map((author, index) => ({
        paperId: paper.id,
        fullName: author.fullName || "Author pending",
        email: author.email || user.email,
        institution: author.institution || "Not provided",
        department: author.department || null,
        country: author.country || "Other",
        designation: author.designation || null,
        isCorresponding: author.isCorresponding,
        orderIndex: index,
      })),
    });
  }

  const file = formData.get("manuscript");
  if (file instanceof File && file.size > 0) {
    const stored = await storeUpload(file, "manuscripts");
    if (!stored.ok) return { error: stored.error };
    const previous = await prisma.paperFile.findMany({
      where: { paperId: paper.id, kind: "MANUSCRIPT" },
    });
    await prisma.paperFile.create({
      data: {
        paperId: paper.id,
        kind: "MANUSCRIPT",
        version: 1,
        originalName: stored.meta.originalName,
        storedName: stored.meta.storedName,
        mimeType: stored.meta.mimeType,
        sizeBytes: stored.meta.sizeBytes,
        sha256: stored.meta.sha256,
        uploadedById: user.id,
      },
    });
    for (const old of previous) {
      await deleteStored("manuscripts", old.storedName);
      await prisma.paperFile.delete({ where: { id: old.id } });
    }
  }

  await logAudit({
    actorId: user.id,
    action: "paper.draft_saved",
    entityType: "ResearchPaper",
    entityId: paper.id,
  });

  revalidatePath("/dashboard/submissions");
  return { success: "Draft saved. You can continue this submission from your dashboard.", draftId: paper.id };
}

async function submitPaper(formData: FormData): Promise<ActionState> {
  const user = await requireActiveUser();
  if (!user.emailVerifiedAt) {
    return { error: "Verify your email address before submitting a research paper." };
  }

  const parsedPayload = parsePayload(formData);
  if (!parsedPayload) return { error: "The submission data could not be read. Please reload and try again." };
  const payload = normalisePayload(parsedPayload);

  const parsed = submissionSchema.safeParse({
    title: payload.title,
    abstract: payload.abstract,
    keywords: payload.keywords,
    categoryId: payload.categoryId,
    subject: payload.subject,
    researchType: payload.researchType,
    language: payload.language,
    authors: payload.authors,
    declarations: payload.declarations,
  });
  if (!parsed.success) {
    return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const correspondingCount = parsed.data.authors.filter((author) => author.isCorresponding).length;
  if (correspondingCount !== 1) {
    return { error: "Select exactly one corresponding author." };
  }

  const category = await prisma.researchCategory.findUnique({ where: { id: parsed.data.categoryId } });
  if (!category || !category.isActive) {
    return { error: "Select a valid research category." };
  }

  const draftId = String(formData.get("draftId") ?? "");
  let draft = null;
  if (draftId) {
    draft = await prisma.researchPaper.findUnique({
      where: { id: draftId },
      include: { files: { where: { kind: "MANUSCRIPT" }, orderBy: { createdAt: "desc" } } },
    });
    if (!draft || draft.researcherId !== user.id || draft.status !== "DRAFT") {
      return { error: "This draft is no longer available for submission." };
    }
  }

  const file = formData.get("manuscript");
  let stored: Awaited<ReturnType<typeof storeUpload>> | null = null;
  if (file instanceof File && file.size > 0) {
    stored = await storeUpload(file, "manuscripts");
    if (!stored.ok) return { error: stored.error };
  }

  if (!stored && !draft?.files[0]) {
    return { error: "Attach a manuscript file (PDF or DOCX) before submitting.", fieldErrors: { manuscript: "A manuscript file is required." } };
  }

  let submitted;
  try {
    submitted = await prisma.$transaction(async (tx) => {
      const paperId = await allocatePaperId(tx);
      const now = new Date();

      let paper;
      if (draft) {
        paper = await tx.researchPaper.update({
          where: { id: draft.id },
          data: {
            paperId,
            title: parsed.data.title,
            abstract: parsed.data.abstract,
            keywords: parsed.data.keywords,
            categoryId: parsed.data.categoryId,
            subject: parsed.data.subject,
            researchType: parsed.data.researchType,
            language: parsed.data.language,
            status: "SUBMITTED",
            submittedAt: now,
            rejectionReason: null,
            revisionInstructions: null,
          },
        });
        await tx.paperAuthor.deleteMany({ where: { paperId: paper.id } });
      } else {
        paper = await tx.researchPaper.create({
          data: {
            paperId,
            researcherId: user.id,
            title: parsed.data.title,
            abstract: parsed.data.abstract,
            keywords: parsed.data.keywords,
            categoryId: parsed.data.categoryId,
            subject: parsed.data.subject,
            researchType: parsed.data.researchType,
            language: parsed.data.language,
            status: "SUBMITTED",
            submittedAt: now,
          },
        });
      }

      await tx.paperAuthor.createMany({
        data: parsed.data.authors.map((author, index) => ({
          paperId: paper.id,
          fullName: author.fullName,
          email: author.email,
          institution: author.institution,
          department: author.department || null,
          country: author.country,
          designation: author.designation || null,
          isCorresponding: author.isCorresponding,
          orderIndex: index,
        })),
      });

      let fileRecordId: string | null = draft?.files[0]?.id ?? null;
      if (stored && stored.ok) {
        const record = await tx.paperFile.create({
          data: {
            paperId: paper.id,
            kind: "MANUSCRIPT",
            version: 1,
            originalName: stored.meta.originalName,
            storedName: stored.meta.storedName,
            mimeType: stored.meta.mimeType,
            sizeBytes: stored.meta.sizeBytes,
            sha256: stored.meta.sha256,
            uploadedById: user.id,
          },
        });
        fileRecordId = record.id;
      }

      if (fileRecordId) {
        await tx.paperVersion.upsert({
          where: { paperId_version: { paperId: paper.id, version: 1 } },
          update: { fileId: fileRecordId },
          create: { paperId: paper.id, version: 1, fileId: fileRecordId, note: "Initial submission", createdById: user.id },
        });
      }

      await tx.paperStatusHistory.create({
        data: {
          paperId: paper.id,
          fromStatus: "DRAFT",
          toStatus: "SUBMITTED",
          changedById: user.id,
          note: "Manuscript submitted for editorial review",
        },
      });

      return paper;
    });
  } catch (error) {
    console.error("[papers] submission failed", error);
    if (stored && stored.ok) await deleteStored("manuscripts", stored.meta.storedName);
    return { error: "The submission could not be saved. Please try again." };
  }

  await logAudit({
    actorId: user.id,
    action: "paper.submitted",
    entityType: "ResearchPaper",
    entityId: submitted.id,
    metadata: { paperId: submitted.paperId },
  });

  await notifyModerators({
    title: "New research paper submitted",
    body: `${user.name} submitted ${submitted.paperId} — ${submitted.title}`,
    link: `/moderator/submissions/${submitted.id}`,
  });

  await sendTemplateEmail({
    to: user.email,
    templateKey: "paper_submitted",
    variables: {
      name: user.name,
      paperTitle: submitted.title,
      paperId: submitted.paperId ?? "",
      submissionDate: formatDate(submitted.submittedAt),
      paperUrl: appUrl(`/dashboard/submissions/${submitted.id}`),
    },
    userId: user.id,
    dedupeKey: `paper-submitted:${submitted.paperId}`,
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/submissions");
  redirect(`/dashboard/submissions/${submitted.id}?submitted=1`);
}

export async function paperSubmissionAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const intent = String(formData.get("intent") ?? "submit");
  if (intent === "draft") return saveDraft(formData);
  return submitPaper(formData);
}

export async function revisePaperAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireActiveUser();
  const paperId = String(formData.get("paperId") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 1000);

  const paper = await prisma.researchPaper.findUnique({
    where: { id: paperId },
    include: { files: { orderBy: { version: "desc" } }, versions: { orderBy: { version: "desc" } } },
  });

  if (!paper || paper.researcherId !== user.id) {
    return { error: "This submission could not be found." };
  }
  if (paper.status !== "REVISION_REQUESTED") {
    return { error: "A revised manuscript can only be uploaded when a revision has been requested." };
  }

  const file = formData.get("manuscript");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Attach the revised manuscript file." };
  }

  const stored = await storeUpload(file, "manuscripts");
  if (!stored.ok) return { error: stored.error };

  const nextVersion = (paper.versions[0]?.version ?? 1) + 1;

  try {
    await prisma.$transaction(async (tx) => {
      const fileRecord = await tx.paperFile.create({
        data: {
          paperId: paper.id,
          kind: "REVISION",
          version: nextVersion,
          originalName: stored.meta.originalName,
          storedName: stored.meta.storedName,
          mimeType: stored.meta.mimeType,
          sizeBytes: stored.meta.sizeBytes,
          sha256: stored.meta.sha256,
          uploadedById: user.id,
        },
      });

      await tx.paperVersion.create({
        data: {
          paperId: paper.id,
          version: nextVersion,
          fileId: fileRecord.id,
          note: note || `Revised manuscript (version ${nextVersion})`,
          createdById: user.id,
        },
      });

      await tx.researchPaper.update({
        where: { id: paper.id },
        data: { status: "RESUBMITTED" },
      });

      await tx.paperStatusHistory.create({
        data: {
          paperId: paper.id,
          fromStatus: "REVISION_REQUESTED",
          toStatus: "RESUBMITTED",
          changedById: user.id,
          note: note || `Revised manuscript version ${nextVersion} uploaded`,
        },
      });
    });
  } catch (error) {
    console.error("[papers] revision upload failed", error);
    await deleteStored("manuscripts", stored.meta.storedName);
    return { error: "The revised manuscript could not be saved. Please try again." };
  }

  await logAudit({
    actorId: user.id,
    action: "paper.revision_uploaded",
    entityType: "ResearchPaper",
    entityId: paper.id,
    metadata: { version: nextVersion },
  });

  await notifyModerators({
    title: "Revised manuscript uploaded",
    body: `${user.name} uploaded version ${nextVersion} of ${paper.paperId}.`,
    link: `/moderator/submissions/${paper.id}`,
  });

  revalidatePath(`/dashboard/submissions/${paper.id}`);
  revalidatePath("/dashboard/submissions");
  return { success: `Revised manuscript uploaded (version ${nextVersion}). It is now awaiting editorial review.` };
}
