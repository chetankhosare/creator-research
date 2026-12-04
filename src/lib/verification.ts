import "server-only";

import crypto from "node:crypto";
import { prisma } from "./db";
import { consumeAuthToken, appUrl } from "./auth";
import { sendTemplateEmail } from "./mail";
import { notifyModerators } from "./notify";
import { getSettings } from "./settings";

function safeEqual(a: string, b: string) {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
}

export { safeEqual };

/** Activates a verified account and completes any pending admin application. */
export async function verifyEmailToken(token: string) {
  try {
    const user = await consumeAuthToken(token, "EMAIL_VERIFICATION");
    if (!user) {
      return { ok: false as const, error: "This verification link is invalid or has expired." };
    }

    const now = new Date();
    const activated =
      user.status === "PENDING_VERIFICATION"
        ? await prisma.user.update({
            where: { id: user.id },
            data: {
              status: "ACTIVE",
              emailVerifiedAt: user.emailVerifiedAt ?? now,
            },
            include: { profile: true },
          })
        : user;

    await prisma.userProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: {},
    });

    const application = await prisma.adminAccessApplication.findFirst({
      where: { applicantUserId: user.id },
      orderBy: { createdAt: "desc" },
    });

    if (application && application.status === "PENDING") {
      await notifyModerators({
        title: "New admin access application",
        body: `${user.name} (${user.email}) has applied for administrative access and verified their email.`,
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
            organization: application.organization,
            designation: application.designation,
            reviewUrl: appUrl(`/moderator/applications/${application.id}`),
          },
          dedupeKey: `moderator-application:${application.id}`,
        });
      }
    }

    await sendTemplateEmail({
      to: user.email,
      templateKey: "welcome",
      variables: { name: user.name, loginUrl: appUrl("/login") },
      userId: user.id,
      dedupeKey: `welcome:${user.id}`,
    });

    return { ok: true as const, user: activated };
  } catch (error) {
    console.error("[verify] failed", error);
    return {
      ok: false as const,
      error: "We could not verify this link. Please request a new verification email.",
    };
  }
}
