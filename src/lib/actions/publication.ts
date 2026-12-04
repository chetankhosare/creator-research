"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { appUrl, requireStaff } from "@/lib/auth";
import { buildCertificatePdf, buildPublicationPdf } from "@/lib/pdf";
import { areaForKind, deleteStored, readStored, storeGenerated } from "@/lib/storage";
import { publicationSchema } from "@/lib/validation";
import { sendTemplateEmail } from "@/lib/mail";
import { notifyUser } from "@/lib/notify";
import { logAudit } from "@/lib/audit";
import { formatDate } from "@/lib/utils";
import type { ActionState } from "@/lib/action-state";
import type { PaperFile, Publication, PublicationIssue, PublicationTemplate, PublicationVolume, ResearchPaper, User } from "@prisma/client";

type PaperWithEverything = ResearchPaper & {
  researcher: User;
  category: { name: string };
  authors: { fullName: string; email: string; institution: string; department: string | null; country: string; isCorresponding: boolean }[];
  files: PaperFile[];
  publication: (Publication & { volume: PublicationVolume; issue: PublicationIssue }) | null;
};

async function loadPaper(paperId: string): Promise<PaperWithEverything | null> {
  return prisma.researchPaper.findUnique({
    where: { id: paperId },
    include: {
      researcher: true,
      category: true,
      authors: { orderBy: { orderIndex: "asc" } },
      files: { orderBy: [{ version: "desc" }, { createdAt: "desc" }] },
      publication: { include: { volume: true, issue: true } },
    },
  });
}

async function activeTemplate(): Promise<PublicationTemplate | null> {
  return prisma.publicationTemplate.findFirst({
    where: { isActive: true },
    orderBy: { updatedAt: "desc" },
  });
}

async function manuscriptFor(paper: PaperWithEverything) {
  const manuscript = paper.files.find(
    (file) => file.kind === "MANUSCRIPT" || file.kind === "REVISION",
  );
  if (!manuscript) return null;
  if (manuscript.mimeType !== "application/pdf" && !manuscript.mimeType.includes("wordprocessingml")) {
    return null;
  }
  const buffer = await readStored(areaForKind(manuscript.kind), manuscript.storedName);
  return { buffer, mimeType: manuscript.mimeType };
}

function revalidatePublication(paperId: string, registrationId: string | null) {
  revalidatePath("/admin/publication");
  revalidatePath("/admin/published");
  revalidatePath("/moderator/publication");
  revalidatePath("/moderator/published");
  revalidatePath(`/admin/submissions/${paperId}`);
  revalidatePath(`/moderator/submissions/${paperId}`);
  revalidatePath(`/dashboard/submissions/${paperId}`);
  revalidatePath("/dashboard/published");
  revalidatePath("/publications");
  if (registrationId) revalidatePath(`/publications/${registrationId}`);
}

/**
 * Generates the branded, watermarked publication document and marks the paper
 * ready for publication. The submitted manuscript itself is never modified.
 */
export async function preparePublicationAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const staff = await requireStaff();
  const paperId = String(formData.get("paperId") ?? "");

  const paper = await loadPaper(paperId);
  if (!paper) return { error: "This submission could not be found." };
  if (paper.status !== "APPROVED" && paper.status !== "READY_FOR_PUBLICATION") {
    return { error: "Only approved papers can be prepared for publication." };
  }
  if (!paper.paperId) return { error: "The submission has no registration ID." };

  const template = await activeTemplate();
  const original = await manuscriptFor(paper);
  if (!original) {
    return { error: "The manuscript file could not be read for formatting." };
  }

  const fallbackVolume = await prisma.publicationVolume.findFirst({
    orderBy: [{ year: "desc" }, { number: "desc" }],
    include: { issues: { orderBy: { number: "asc" }, take: 1 } },
  });
  const fallbackIssue = paper.publication?.issue ?? fallbackVolume?.issues[0] ?? null;
  const volume = paper.publication?.volume ?? fallbackVolume ?? null;
  if (!volume || !fallbackIssue) {
    return {
      error:
        "Create at least one volume and issue before preparing a publication document.",
    };
  }

  let pdf: Uint8Array;
  try {
    pdf = await buildPublicationPdf({
      paper: {
        paperId: paper.paperId,
        title: paper.title,
        abstract: paper.abstract,
        keywords: paper.keywords,
        subject: paper.subject,
        researchType: paper.researchType,
        categoryName: paper.category.name,
        authors: paper.authors,
      },
      publication: {
        date: new Date(),
        volumeNumber: volume.number,
        volumeYear: volume.year,
        issueNumber: fallbackIssue.number,
        pageStart: paper.publication?.pageStart ?? null,
        pageEnd: paper.publication?.pageEnd ?? null,
      },
      template,
      original,
      preview: true,
    });
  } catch (error) {
    console.error("[publication] preview generation failed", error);
    return { error: "The publication document could not be generated from this manuscript." };
  }

  const stored = await storeGenerated(pdf, "publications");
  const previous = await prisma.paperFile.findMany({
    where: { paperId: paper.id, kind: "PUBLICATION" },
  });

  try {
    await prisma.$transaction(async (tx) => {
      await tx.paperFile.deleteMany({ where: { paperId: paper.id, kind: "PUBLICATION" } });
      await tx.paperFile.create({
        data: {
          paperId: paper.id,
          kind: "PUBLICATION",
          version: 1,
          originalName: `${paper.paperId}-preview.pdf`,
          storedName: stored.storedName,
          mimeType: "application/pdf",
          sizeBytes: stored.sizeBytes,
          sha256: stored.sha256,
          uploadedById: staff.id,
        },
      });

      if (paper.status !== "READY_FOR_PUBLICATION") {
        await tx.researchPaper.update({
          where: { id: paper.id },
          data: { status: "READY_FOR_PUBLICATION" },
        });
        await tx.paperStatusHistory.create({
          data: {
            paperId: paper.id,
            fromStatus: paper.status,
            toStatus: "READY_FOR_PUBLICATION",
            changedById: staff.id,
            note: `Publication document prepared by ${staff.name}`,
          },
        });
      }
    });
  } catch (error) {
    console.error("[publication] prepare failed", error);
    await deleteStored("publications", stored.storedName);
    return { error: "The prepared publication document could not be saved. Please try again." };
  }

  for (const old of previous) {
    await deleteStored("publications", old.storedName);
  }

  await logAudit({
    actorId: staff.id,
    action: "publication.prepared",
    entityType: "ResearchPaper",
    entityId: paper.id,
    metadata: { paperId: paper.paperId },
  });

  await notifyUser({
    userId: paper.researcherId,
    kind: "PUBLICATION",
    title: "Publication document prepared",
    body: `${paper.paperId} has been formatted and is awaiting its volume and issue assignment.`,
    link: `/dashboard/submissions/${paper.id}`,
  });

  revalidatePublication(paper.id, paper.paperId);

  return {
    success: `Publication document generated for ${paper.paperId}. Review the preview, then assign the volume and issue to publish.`,
  };
}

/** Assigns the volume/issue and publishes the paper with its formatted PDF and certificate. */
export async function publishPublicationAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const staff = await requireStaff();

  const parsed = publicationSchema.safeParse({
    paperId: String(formData.get("paperId") ?? ""),
    volumeId: String(formData.get("volumeId") ?? ""),
    issueId: String(formData.get("issueId") ?? ""),
    publicationDate: String(formData.get("publicationDate") ?? ""),
    pageStart: String(formData.get("pageStart") ?? "") || undefined,
    pageEnd: String(formData.get("pageEnd") ?? "") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the publication details." };
  }

  const data = parsed.data;
  const paper = await loadPaper(data.paperId);
  if (!paper) return { error: "This submission could not be found." };
  if (!paper.paperId) return { error: "The submission has no registration ID." };
  if (paper.status !== "APPROVED" && paper.status !== "READY_FOR_PUBLICATION") {
    return {
      error: "Only approved or prepared papers can be published.",
    };
  }

  const issue = await prisma.publicationIssue.findUnique({
    where: { id: data.issueId },
    include: { volume: true },
  });
  if (!issue || issue.volumeId !== data.volumeId) {
    return { error: "Select a valid issue belonging to the chosen volume." };
  }
  if (data.pageStart && data.pageEnd && data.pageEnd < data.pageStart) {
    return { error: "The end page must not precede the start page." };
  }

  const publicationDate = new Date(`${data.publicationDate}T00:00:00`);
  if (Number.isNaN(publicationDate.getTime())) return { error: "Select a valid publication date." };
  if (publicationDate.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
    return { error: "The publication date cannot be in the future." };
  }

  const template = await activeTemplate();
  const original = await manuscriptFor(paper);
  if (!original) return { error: "The manuscript file could not be read for publication." };

  let pdf: Uint8Array;
  let certificate: Uint8Array;
  try {
    pdf = await buildPublicationPdf({
      paper: {
        paperId: paper.paperId,
        title: paper.title,
        abstract: paper.abstract,
        keywords: paper.keywords,
        subject: paper.subject,
        researchType: paper.researchType,
        categoryName: paper.category.name,
        authors: paper.authors,
      },
      publication: {
        date: publicationDate,
        volumeNumber: issue.volume.number,
        volumeYear: issue.volume.year,
        issueNumber: issue.number,
        pageStart: data.pageStart ?? null,
        pageEnd: data.pageEnd ?? null,
      },
      template,
      original,
      preview: false,
    });

    certificate = await buildCertificatePdf({
      paperId: paper.paperId,
      title: paper.title,
      authors: paper.authors.map((author) => author.fullName).join(", "),
      volume: String(issue.volume.number),
      issue: String(issue.number),
      volumeYear: issue.volume.year,
      date: publicationDate,
      primaryColor: template?.primaryColor,
      accentColor: template?.accentColor,
    });
  } catch (error) {
    console.error("[publication] generation failed", error);
    return { error: "The publication PDF or certificate could not be generated." };
  }

  const storedPdf = await storeGenerated(pdf, "publications");
  const storedCertificate = await storeGenerated(certificate, "certificates");

  const previousFiles = await prisma.paperFile.findMany({
    where: {
      paperId: paper.id,
      kind: { in: ["PUBLICATION", "CERTIFICATE"] },
    },
  });

  try {
    await prisma.$transaction(async (tx) => {
      await tx.paperFile.deleteMany({
        where: { paperId: paper.id, kind: { in: ["PUBLICATION", "CERTIFICATE"] } },
      });

      const pdfFile = await tx.paperFile.create({
        data: {
          paperId: paper.id,
          kind: "PUBLICATION",
          version: 1,
          originalName: `${paper.paperId}-publication.pdf`,
          storedName: storedPdf.storedName,
          mimeType: "application/pdf",
          sizeBytes: storedPdf.sizeBytes,
          sha256: storedPdf.sha256,
          uploadedById: staff.id,
        },
      });
      const certificateFile = await tx.paperFile.create({
        data: {
          paperId: paper.id,
          kind: "CERTIFICATE",
          version: 1,
          originalName: `${paper.paperId}-certificate.pdf`,
          storedName: storedCertificate.storedName,
          mimeType: "application/pdf",
          sizeBytes: storedCertificate.sizeBytes,
          sha256: storedCertificate.sha256,
          uploadedById: staff.id,
        },
      });

      await tx.publication.upsert({
        where: { paperId: paper.id },
        create: {
          paperId: paper.id,
          volumeId: issue.volumeId,
          issueId: issue.id,
          publicationDate,
          pageStart: data.pageStart ?? null,
          pageEnd: data.pageEnd ?? null,
          pdfFileId: pdfFile.id,
          certificateFileId: certificateFile.id,
          publishedById: staff.id,
        },
        update: {
          volumeId: issue.volumeId,
          issueId: issue.id,
          publicationDate,
          pageStart: data.pageStart ?? null,
          pageEnd: data.pageEnd ?? null,
          pdfFileId: pdfFile.id,
          certificateFileId: certificateFile.id,
          publishedById: staff.id,
        },
      });

      await tx.researchPaper.update({
        where: { id: paper.id },
        data: { status: "PUBLISHED", publishedAt: new Date() },
      });

      await tx.paperStatusHistory.create({
        data: {
          paperId: paper.id,
          fromStatus: paper.status,
          toStatus: "PUBLISHED",
          changedById: staff.id,
          note: `Published in Volume ${issue.volume.number}, Issue ${issue.number} (${issue.volume.year})`,
        },
      });
    });
  } catch (error) {
    console.error("[publication] publish failed", error);
    await deleteStored("publications", storedPdf.storedName);
    await deleteStored("certificates", storedCertificate.storedName);
    return { error: "Publication could not be recorded. No changes were made." };
  }

  for (const previous of previousFiles) {
    await deleteStored(areaForKind(previous.kind), previous.storedName);
  }

  await logAudit({
    actorId: staff.id,
    action: "publication.published",
    entityType: "ResearchPaper",
    entityId: paper.id,
    metadata: {
      paperId: paper.paperId,
      volume: issue.volume.number,
      issue: issue.number,
      year: issue.volume.year,
    },
  });

  await notifyUser({
    userId: paper.researcherId,
    kind: "PUBLICATION",
    title: "Your research paper is published",
    body: `${paper.paperId} is now available in the Creator Research digital library.`,
    link: `/publications/${paper.paperId}`,
  });

  const downloadUrl = appUrl(`/api/files/${(await prisma.publication.findUnique({ where: { paperId: paper.id } }))?.pdfFileId ?? ""}`);
  const certificateUrl = appUrl(`/api/files/${(await prisma.publication.findUnique({ where: { paperId: paper.id } }))?.certificateFileId ?? ""}`);

  await sendTemplateEmail({
    to: paper.researcher.email,
    templateKey: "paper_published",
    variables: {
      name: paper.researcher.name,
      paperTitle: paper.title,
      paperId: paper.paperId,
      publicationDate: formatDate(publicationDate),
      volumeIssue: `Volume ${issue.volume.number}, Issue ${issue.number} (${issue.volume.year})`,
      paperUrl: appUrl(`/publications/${paper.paperId}`),
      downloadUrl,
      certificateLink: `<a href="${certificateUrl}" style="color:#1f65a8;margin-left:12px;">Download certificate</a>`,
    },
    userId: paper.researcherId,
    dedupeKey: `paper-published:${paper.id}`,
  });

  revalidatePublication(paper.id, paper.paperId);

  return {
    success: `${paper.paperId} is published in Volume ${issue.volume.number}, Issue ${issue.number} (${issue.volume.year}). The formatted PDF and certificate are available.`,
  };
}
