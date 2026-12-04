"use server";

import { prisma } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { adminApplicationUpdateSchema, fieldErrors, firstError } from "@/lib/validation";
import { notifyModerators } from "@/lib/notify";
import { sendTemplateEmail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { appUrl } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";

export async function updateAdminApplicationAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireActiveUser();

  const application = await prisma.adminAccessApplication.findFirst({
    where: { applicantUserId: user.id },
    orderBy: { createdAt: "desc" },
  });

  if (!application) {
    return { error: "No administrative access application was found for this account." };
  }
  if (application.status !== "INFORMATION_REQUIRED") {
    return {
      error: "This application cannot be updated at this stage.",
    };
  }
  if (!user.emailVerifiedAt) {
    return { error: "Verify your email address before updating the application." };
  }

  const parsed = adminApplicationUpdateSchema.safeParse({
    organization: String(formData.get("organization") ?? ""),
    designation: String(formData.get("designation") ?? ""),
    applicationReason: String(formData.get("applicationReason") ?? ""),
    additionalInformation: String(formData.get("additionalInformation") ?? ""),
  });

  if (!parsed.success) {
    return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  await prisma.$transaction(async (tx) => {
    const current = await tx.adminAccessApplication.findUnique({
      where: { id: application.id },
    });
    if (!current || current.status !== "INFORMATION_REQUIRED") {
      throw new Error("Application state changed");
    }
    await tx.adminAccessApplication.update({
      where: { id: application.id },
      data: {
        organization: parsed.data.organization,
        designation: parsed.data.designation,
        applicationReason: parsed.data.applicationReason,
        additionalInformation: parsed.data.additionalInformation || null,
        status: "PENDING",
        reviewedAt: null,
        reviewedById: null,
      },
    });
    await tx.userProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        institution: parsed.data.organization,
        designation: parsed.data.designation,
      },
      update: {
        institution: parsed.data.organization,
        designation: parsed.data.designation,
      },
    });
  });

  await logAudit({
    actorId: user.id,
    action: "admin_application.updated",
    entityType: "AdminAccessApplication",
    entityId: application.id,
  });

  await notifyModerators({
    title: "Admin application updated",
    body: `${user.name} has resubmitted their administrative access application.`,
    link: `/moderator/applications/${application.id}`,
  });

  const settings = await getSettings();
  const moderatorEmail = settings["moderator.notificationEmail"];
  if (moderatorEmail) {
    await sendTemplateEmail({
      to: moderatorEmail,
      templateKey: "moderator_new_application",
      variables: {
        name: user.name,
        email: user.email,
        organization: parsed.data.organization,
        designation: parsed.data.designation,
        reviewUrl: appUrl(`/moderator/applications/${application.id}`),
      },
      dedupeKey: `moderator-application-resubmit:${application.id}:${Date.now()}`,
    });
  }

  return {
    success:
      "Your application has been updated and returned to the moderator's review queue.",
  };
}
