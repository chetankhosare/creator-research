"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { appUrl, requireModerator } from "@/lib/auth";
import { cleanText, sanitizeRichHtml } from "@/lib/sanitize";
import {
  sendTemplateEmail,
  sendTestEmail,
  deliverEmail,
  emailTransportConfigured,
} from "@/lib/mail";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyUser } from "@/lib/notify";
import { logAudit } from "@/lib/audit";
import { updateSettings } from "@/lib/settings";
import { slugify, formatDate } from "@/lib/utils";
import type { ActionState } from "@/lib/action-state";
import type { ApplicationStatus, ContactStatus } from "@prisma/client";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function revalidateApplications(id?: string) {
  revalidatePath("/moderator");
  revalidatePath("/moderator/applications");
  if (id) revalidatePath(`/moderator/applications/${id}`);
  revalidatePath("/admin-application");
  revalidatePath("/moderator/users");
  revalidatePath("/moderator/admins");
}

/* -------------------------------------------------------------------------- */
/* Admin access applications                                                  */
/* -------------------------------------------------------------------------- */

const APPLICATION_DECISIONS = ["UNDER_REVIEW", "INFORMATION_REQUIRED", "APPROVED", "REJECTED"] as const;

export async function reviewAdminApplicationAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const id = String(formData.get("applicationId") ?? "");
  const decision = String(formData.get("decision") ?? "") as ApplicationStatus;
  const notes = cleanText(String(formData.get("notes") ?? ""), 2000);
  const reason = cleanText(String(formData.get("reason") ?? ""), 2000);

  if (!APPLICATION_DECISIONS.includes(decision as (typeof APPLICATION_DECISIONS)[number])) {
    return { error: "Select a valid application decision." };
  }

  const application = await prisma.adminAccessApplication.findUnique({
    where: { id },
    include: { applicant: true },
  });
  if (!application) return { error: "This application could not be found." };

  if (application.status === "APPROVED") {
    return { error: "This application has already been approved." };
  }
  if (application.applicant.role === "MODERATOR") {
    return { error: "Moderator accounts cannot be processed through applications." };
  }
  if (decision === "INFORMATION_REQUIRED" && !notes) {
    return { error: "Describe the information required so the applicant can respond." };
  }
  if (decision === "REJECTED" && !reason) {
    return { error: "Provide a reason for the rejection." };
  }
  if (decision === "APPROVED" && !application.applicant.emailVerifiedAt) {
    return { error: "The applicant must verify their email address before approval." };
  }

  let alreadyApproved = false;

  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.adminAccessApplication.findUnique({
        where: { id: application.id },
      });
      if (!current || current.status === "APPROVED") {
        alreadyApproved = true;
        return;
      }

      await tx.adminAccessApplication.update({
        where: { id: application.id },
        data: {
          status: decision,
          moderatorNotes: notes || current.moderatorNotes,
          rejectionReason: decision === "REJECTED" ? reason : null,
          reviewedById: moderator.id,
          reviewedAt: new Date(),
        },
      });

      if (decision === "APPROVED") {
        // Never allow an application flow to alter a moderator account.
        await tx.user.updateMany({
          where: { id: application.applicantUserId, role: { not: "MODERATOR" } },
          data: { role: "ADMIN" },
        });
      }
    });
  } catch (error) {
    console.error("[moderator] application review failed", error);
    return { error: "The application decision could not be saved. Please try again." };
  }

  if (alreadyApproved) return { error: "This application has already been approved." };

  await logAudit({
    actorId: moderator.id,
    action: `admin_application.${decision.toLowerCase()}`,
    entityType: "AdminAccessApplication",
    entityId: application.id,
    metadata: { applicantUserId: application.applicantUserId },
  });

  const statusUrl = appUrl("/admin-application");
  const applicant = application.applicant;

  if (decision === "APPROVED") {
    await sendTemplateEmail({
      to: applicant.email,
      templateKey: "admin_application_approved",
      variables: {
        name: applicant.name,
        email: applicant.email,
        approvalDate: formatDate(new Date()),
        loginUrl: appUrl("/login"),
      },
      userId: applicant.id,
      dedupeKey: `admin-application-approved:${application.id}`,
    });
    await notifyUser({
      userId: applicant.id,
      kind: "APPLICATION",
      title: "Administrative access approved",
      body: "Your application has been approved. Sign in with your existing credentials to open the admin workspace.",
      link: "/admin",
    });
  } else if (decision === "REJECTED") {
    await sendTemplateEmail({
      to: applicant.email,
      templateKey: "admin_application_rejected",
      variables: { name: applicant.name, rejectionReason: reason },
      userId: applicant.id,
      dedupeKey: `admin-application-rejected:${application.id}`,
    });
    await notifyUser({
      userId: applicant.id,
      kind: "APPLICATION",
      title: "Admin access application not approved",
      body: "The moderator has reviewed your application. See your application page for the outcome.",
      link: "/admin-application",
    });
  } else if (decision === "INFORMATION_REQUIRED") {
    await sendTemplateEmail({
      to: applicant.email,
      templateKey: "admin_application_info_required",
      variables: { name: applicant.name, moderatorMessage: notes, statusUrl },
      userId: applicant.id,
      dedupeKey: `admin-application-info:${application.id}:${Date.now()}`,
    });
    await notifyUser({
      userId: applicant.id,
      kind: "APPLICATION",
      title: "More information needed for your application",
      body: "The moderator has requested additional information about your admin access application.",
      link: "/admin-application",
    });
  } else {
    await notifyUser({
      userId: applicant.id,
      kind: "APPLICATION",
      title: "Your admin application is under review",
      body: "The moderator is currently reviewing your application for administrative access.",
      link: "/admin-application",
    });
  }

  revalidateApplications(application.id);

  return { success: `Application ${decision.toLowerCase().replace("_", " ")} — the applicant has been notified.` };
}

/* -------------------------------------------------------------------------- */
/* Users & admins                                                             */
/* -------------------------------------------------------------------------- */

export async function setUserStatusAction(formData: FormData) {
  const moderator = await requireModerator();
  const userId = String(formData.get("userId") ?? "");
  const action = String(formData.get("statusAction") ?? "");

  if (userId === moderator.id) return;
  if (action !== "suspend" && action !== "activate") return;

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.role === "MODERATOR") return;

  await prisma.user.updateMany({
    where: { id: userId, role: { not: "MODERATOR" } },
    data: { status: action === "suspend" ? "SUSPENDED" : "ACTIVE" },
  });

  if (action === "suspend") {
    await prisma.session.deleteMany({ where: { userId } });
  }

  await logAudit({
    actorId: moderator.id,
    action: `user.${action}`,
    entityType: "User",
    entityId: userId,
    metadata: { email: target.email },
  });

  await notifyUser({
    userId,
    kind: "SYSTEM",
    title: action === "suspend" ? "Your account has been suspended" : "Your account has been reactivated",
    body:
      action === "suspend"
        ? "Contact the Creator Research editorial office if you believe this is an error."
        : "You can sign in and continue using Creator Research.",
    link: action === "suspend" ? undefined : "/login",
  });

  revalidatePath("/moderator/users");
  revalidatePath("/moderator/admins");
}

export async function revokeAdminAccessAction(formData: FormData) {
  const moderator = await requireModerator();
  const userId = String(formData.get("userId") ?? "");

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.role !== "ADMIN") return;

  await prisma.user.update({
    where: { id: userId },
    data: { role: "RESEARCHER" },
  });

  await logAudit({
    actorId: moderator.id,
    action: "admin.access_revoked",
    entityType: "User",
    entityId: userId,
    metadata: { email: target.email },
  });

  await notifyUser({
    userId,
    kind: "SYSTEM",
    title: "Administrative access updated",
    body: "Your account now has researcher access. Contact the moderator if you have questions.",
    link: "/dashboard",
  });

  revalidatePath("/moderator/admins");
  revalidatePath("/moderator/users");
}

/* -------------------------------------------------------------------------- */
/* Research categories                                                        */
/* -------------------------------------------------------------------------- */

export async function saveCategoryAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const id = String(formData.get("id") ?? "");
  const name = cleanText(String(formData.get("name") ?? ""), 120);
  const description = cleanText(String(formData.get("description") ?? ""), 500);
  const isActive = formData.get("isActive") === "on";
  const sortOrder = Number(formData.get("sortOrder") ?? 0);

  if (name.length < 2) return { error: "Enter a category name of at least 2 characters." };

  const slug = slugify(name);
  if (!slug) return { error: "The category name must contain letters or numbers." };

  const clash = await prisma.researchCategory.findFirst({
    where: { OR: [{ name }, { slug }], NOT: id ? { id } : undefined },
  });
  if (clash) return { error: "A category with this name already exists." };

  try {
    if (id) {
      await prisma.researchCategory.update({
        where: { id },
        data: {
          name,
          slug,
          description: description || null,
          isActive,
          sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
        },
      });
    } else {
      await prisma.researchCategory.create({
        data: {
          name,
          slug,
          description: description || null,
          isActive,
          sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
        },
      });
    }
  } catch (error) {
    console.error("[moderator] category save failed", error);
    return { error: "The category could not be saved." };
  }

  await logAudit({
    actorId: moderator.id,
    action: id ? "category.updated" : "category.created",
    entityType: "ResearchCategory",
    entityId: id || null,
    metadata: { name },
  });

  revalidatePath("/moderator/categories");
  revalidatePath("/");
  revalidatePath("/publications");
  revalidatePath("/dashboard/submit");
  return { success: `Category “${name}” saved.` };
}

export async function toggleCategoryAction(formData: FormData) {
  const moderator = await requireModerator();
  const id = String(formData.get("id") ?? "");
  const category = await prisma.researchCategory.findUnique({ where: { id } });
  if (!category) return;

  await prisma.researchCategory.update({
    where: { id },
    data: { isActive: !category.isActive },
  });

  await logAudit({
    actorId: moderator.id,
    action: category.isActive ? "category.deactivated" : "category.activated",
    entityType: "ResearchCategory",
    entityId: id,
  });

  revalidatePath("/moderator/categories");
  revalidatePath("/publications");
  revalidatePath("/");
}

/* -------------------------------------------------------------------------- */
/* Volumes & issues                                                           */
/* -------------------------------------------------------------------------- */

export async function createVolumeAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const year = Number(formData.get("year") ?? 0);
  const number = Number(formData.get("number") ?? 0);
  const title = cleanText(String(formData.get("title") ?? ""), 160);

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return { error: "Enter a valid publication year." };
  }
  if (!Number.isInteger(number) || number < 1 || number > 99) {
    return { error: "Enter a valid volume number." };
  }
  if (!title) return { error: "Enter a volume title." };

  const existing = await prisma.publicationVolume.findUnique({
    where: { year_number: { year, number } },
  });
  if (existing) return { error: `Volume ${number} for ${year} already exists.` };

  const volume = await prisma.publicationVolume.create({
    data: { year, number, title },
  });

  await logAudit({
    actorId: moderator.id,
    action: "volume.created",
    entityType: "PublicationVolume",
    entityId: volume.id,
    metadata: { year, number },
  });

  revalidatePath("/moderator/volumes");
  revalidatePath("/moderator/publication");
  return { success: `Volume ${number} (${year}) created. Add an issue to begin publishing.` };
}

export async function createIssueAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const volumeId = String(formData.get("volumeId") ?? "");
  const number = Number(formData.get("number") ?? 0);
  const title = cleanText(String(formData.get("title") ?? ""), 160);

  if (!volumeId) return { error: "Select a volume for the issue." };
  if (!Number.isInteger(number) || number < 1 || number > 99) {
    return { error: "Enter a valid issue number." };
  }

  const volume = await prisma.publicationVolume.findUnique({ where: { id: volumeId } });
  if (!volume) return { error: "The selected volume could not be found." };

  const existing = await prisma.publicationIssue.findUnique({
    where: { volumeId_number: { volumeId, number } },
  });
  if (existing) return { error: `Issue ${number} already exists in this volume.` };

  const issue = await prisma.publicationIssue.create({
    data: { volumeId, number, title: title || null },
  });

  await logAudit({
    actorId: moderator.id,
    action: "issue.created",
    entityType: "PublicationIssue",
    entityId: issue.id,
    metadata: { volumeId, number },
  });

  revalidatePath("/moderator/volumes");
  revalidatePath("/moderator/publication");
  return { success: `Issue ${number} added to Volume ${volume.number} (${volume.year}).` };
}

export async function markIssuePublishedAction(formData: FormData) {
  const moderator = await requireModerator();
  const id = String(formData.get("id") ?? "");
  const issue = await prisma.publicationIssue.findUnique({ where: { id } });
  if (!issue) return;

  await prisma.publicationIssue.update({
    where: { id },
    data: { publishedAt: new Date() },
  });

  await logAudit({
    actorId: moderator.id,
    action: "issue.marked_published",
    entityType: "PublicationIssue",
    entityId: id,
  });

  revalidatePath("/moderator/volumes");
}

/* -------------------------------------------------------------------------- */
/* Templates, guidelines & settings                                           */
/* -------------------------------------------------------------------------- */

export async function updatePublicationTemplateAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const id = String(formData.get("id") ?? "");
  const name = cleanText(String(formData.get("name") ?? ""), 120);
  const headerText = cleanText(String(formData.get("headerText") ?? ""), 200);
  const footerText = cleanText(String(formData.get("footerText") ?? ""), 200);
  const primaryColor = String(formData.get("primaryColor") ?? "#0b2038").trim();
  const accentColor = String(formData.get("accentColor") ?? "#1f65a8").trim();
  const fontFamily = String(formData.get("fontFamily") ?? "Times").trim();
  const isActive = formData.get("isActive") === "on";

  if (!name) return { error: "Give the template a name." };
  if (!/^#[0-9a-fA-F]{6}$/.test(primaryColor) || !/^#[0-9a-fA-F]{6}$/.test(accentColor)) {
    return { error: "Colours must be six-digit hex values, for example #0b2038." };
  }

  const template = await prisma.publicationTemplate.findUnique({ where: { id } });
  if (!template) return { error: "This template could not be found." };

  await prisma.$transaction(async (tx) => {
    if (isActive) {
      await tx.publicationTemplate.updateMany({
        where: { isActive: true, NOT: { id } },
        data: { isActive: false },
      });
    }
    await tx.publicationTemplate.update({
      where: { id },
      data: { name, headerText, footerText, primaryColor, accentColor, fontFamily, isActive },
    });
  });

  await logAudit({
    actorId: moderator.id,
    action: "publication_template.updated",
    entityType: "PublicationTemplate",
    entityId: id,
    metadata: { isActive },
  });

  revalidatePath("/moderator/templates");
  return { success: "Publication template saved." };
}

export async function updateEmailTemplateAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const id = String(formData.get("id") ?? "");
  const name = cleanText(String(formData.get("name") ?? ""), 120);
  const subject = cleanText(String(formData.get("subject") ?? ""), 200);
  const bodyHtml = String(formData.get("bodyHtml") ?? "").slice(0, 30000);
  const isEnabled = formData.get("isEnabled") === "on";

  if (!subject) return { error: "Enter an email subject." };
  if (bodyHtml.trim().length < 20) return { error: "Enter the email body content." };

  const template = await prisma.emailTemplate.findUnique({ where: { id } });
  if (!template) return { error: "This email template could not be found." };

  await prisma.emailTemplate.update({
    where: { id },
    data: { name: name || template.name, subject, bodyHtml, isEnabled },
  });

  await logAudit({
    actorId: moderator.id,
    action: "email_template.updated",
    entityType: "EmailTemplate",
    entityId: id,
    metadata: { key: template.key },
  });

  revalidatePath("/moderator/email-templates");
  return { success: "Email template saved." };
}

/**
 * Sends a test message through the configured transport. The result states
 * whether the provider accepted or rejected the request; acceptance is not
 * presented as proof of inbox delivery.
 */
export async function sendTestEmailAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const to = String(formData.get("to") ?? "").trim().toLowerCase();

  if (to.length > 160 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) {
    return { error: "Enter a valid recipient email address." };
  }

  const limit = checkRateLimit(`test-email:${moderator.id}`, 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return { error: "Too many test emails. Please wait a few minutes before trying again." };
  }

  const result = await sendTestEmail({ to, requestedBy: moderator.name });

  await logAudit({
    actorId: moderator.id,
    action: "email.test_sent",
    entityType: "EmailLog",
    metadata: {
      to,
      status: result.status,
      provider: result.provider,
      providerMessageId: result.providerMessageId ?? null,
    },
  });

  revalidatePath("/moderator/email-templates");

  if (result.status === "ACCEPTED") {
    return {
      success: `Resend accepted the test email for ${to}${
        result.providerMessageId ? ` (message id ${result.providerMessageId})` : ""
      }. Accepted means Resend queued the message — it is not proof of inbox delivery. Check the Resend dashboard for delivered, bounced or complained status.`,
    };
  }
  if (result.status === "SENT") {
    return {
      success: `The SMTP server accepted the test email for ${to}${
        result.providerMessageId ? ` (message id ${result.providerMessageId})` : ""
      }. Delivery to the mailbox depends on the receiving server.`,
    };
  }
  if (result.status === "SKIPPED") {
    return {
      error:
        result.provider === "none"
          ? "No email transport is configured, so nothing was sent. Set RESEND_API_KEY (or the SMTP variables) and restart the server."
          : `The test email was not sent: ${result.error ?? "the message was skipped."}`,
    };
  }
  return {
    error: `The test email was not accepted: ${result.error ?? "unknown error"}`,
  };
}

export async function updateGuidelinesAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const html = String(formData.get("html") ?? "");
  if (html.trim().length < 20) return { error: "Enter the guidelines content." };

  const sanitized = sanitizeRichHtml(html.slice(0, 60000));
  await updateSettings({
    "guidelines.html": sanitized,
    "guidelines.updated": new Date().toISOString().slice(0, 10),
  });

  await logAudit({
    actorId: moderator.id,
    action: "guidelines.updated",
    entityType: "WebsiteSetting",
    entityId: "guidelines.html",
  });

  revalidatePath("/guidelines");
  revalidatePath("/moderator/guidelines");
  return { success: "Publication guidelines updated." };
}

const SETTING_KEYS = [
  "site.name",
  "site.shortName",
  "site.tagline",
  "contact.email",
  "contact.phone",
  "contact.address",
  "contact.hours",
  "contact.note",
  "moderator.notificationEmail",
  "submissions.maxUploadMb",
  "submissions.reviewDays",
  "library.intro",
] as const;

export async function updateWebsiteSettingsAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const entries: Record<string, string> = {};

  for (const key of SETTING_KEYS) {
    if (formData.has(key)) {
      entries[key] = cleanText(String(formData.get(key) ?? ""), 2000);
    }
  }

  const uploadMb = Number(entries["submissions.maxUploadMb"]);
  if (entries["submissions.maxUploadMb"] && (!Number.isFinite(uploadMb) || uploadMb < 1 || uploadMb > 50)) {
    return { error: "Maximum upload size must be between 1 and 50 MB." };
  }
  if (entries["contact.email"] && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(entries["contact.email"])) {
    return { error: "Enter a valid contact email address." };
  }

  await updateSettings(entries);

  await logAudit({
    actorId: moderator.id,
    action: "settings.updated",
    entityType: "WebsiteSetting",
    metadata: { keys: Object.keys(entries) },
  });

  revalidatePath("/moderator/settings");
  revalidatePath("/", "layout");
  return { success: "Website settings saved." };
}

export async function updatePaymentSettingsAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const enabled = formData.get("enabled") === "on";
  const currency = cleanText(String(formData.get("currency") ?? "INR"), 8).toUpperCase();
  const instructions = cleanText(String(formData.get("instructions") ?? ""), 2000);

  if (enabled) {
    return {
      error:
        "Payment collection is not implemented in this release. Payment settings remain disabled by architecture only.",
    };
  }

  await updateSettings({
    "payments.enabled": "false",
    "payments.currency": currency || "INR",
    "payments.instructions": instructions,
  });

  await logAudit({
    actorId: moderator.id,
    action: "settings.payment_updated",
    entityType: "WebsiteSetting",
  });

  revalidatePath("/moderator/payments");
  return { success: "Payment settings saved. Payments remain disabled." };
}

/* -------------------------------------------------------------------------- */
/* Contact messages                                                           */
/* -------------------------------------------------------------------------- */

const CONTACT_STATUSES: ContactStatus[] = ["NEW", "READ", "REPLIED", "ARCHIVED"];

export async function updateContactStatusAction(formData: FormData) {
  const moderator = await requireModerator();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as ContactStatus;
  if (!CONTACT_STATUSES.includes(status)) return;

  await prisma.contactMessage.updateMany({
    where: { id },
    data: { status, handledById: moderator.id },
  });

  await logAudit({
    actorId: moderator.id,
    action: "contact_message.status_updated",
    entityType: "ContactMessage",
    entityId: id,
    metadata: { status },
  });

  revalidatePath("/moderator/messages");
  revalidatePath("/admin/messages");
}

export async function replyContactMessageAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const moderator = await requireModerator();
  const id = String(formData.get("id") ?? "");
  const reply = cleanText(String(formData.get("reply") ?? ""), 6000);

  if (reply.length < 10) return { error: "Write a reply of at least 10 characters." };

  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) return { error: "This contact message could not be found." };

  const subject = `Re: ${message.subject}`;
  const result = await deliverEmail({
    to: message.email,
    templateKey: "contact_reply",
    subject,
    html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#1a2433;">
<p>Dear ${escapeHtml(message.name)},</p>
<p>${escapeHtml(reply).replace(/\n/g, "<br />")}</p>
<p style="margin-top:24px;">Regards,<br /><strong>Creator Research</strong><br />Editorial &amp; Administration Team</p>
<hr style="border:none;border-top:1px solid #e4e1d8;margin:24px 0;" />
<p style="font-size:12px;color:#6b7785;">Your original message:</p>
<p style="font-size:12px;color:#6b7785;white-space:pre-line;">${escapeHtml(message.message)}</p>
</div>`,
  });

  await prisma.contactMessage.update({
    where: { id },
    data: { status: "REPLIED", handledById: moderator.id },
  });

  await logAudit({
    actorId: moderator.id,
    action: "contact_message.replied",
    entityType: "ContactMessage",
    entityId: id,
    metadata: { delivered: result.ok ? "yes" : "no" },
  });

  revalidatePath("/moderator/messages");
  revalidatePath("/admin/messages");

  return {
    success: result.ok
      ? emailTransportConfigured()
        ? "Reply sent and the message marked as replied."
        : "Reply recorded. No email transport is configured, so delivery was logged only."
      : "Reply recorded, but email delivery failed. Check the email logs.",
  };
}
