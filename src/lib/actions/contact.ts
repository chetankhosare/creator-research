"use server";

import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { contactSchema, fieldErrors, firstError } from "@/lib/validation";
import { sendTemplateEmail } from "@/lib/mail";
import { notifyModerators } from "@/lib/notify";
import { appUrl } from "@/lib/auth";
import type { ActionState } from "@/lib/action-state";

export async function contactAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const limit = checkRateLimit(`contact:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return { error: "Too many messages from this connection. Please try again later." };
  }

  const parsed = contactSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
  });
  if (!parsed.success) {
    return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const message = await prisma.contactMessage.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: "NEW",
    },
  });

  await notifyModerators({
    title: "New contact message",
    body: `${parsed.data.name} sent an enquiry: ${parsed.data.subject}`,
    link: `/moderator/messages`,
  });

  await sendTemplateEmail({
    to: parsed.data.email,
    templateKey: "contact_received",
    variables: {
      name: parsed.data.name,
      subject: parsed.data.subject,
      supportUrl: appUrl("/contact"),
    },
    dedupeKey: `contact-received:${message.id}`,
  });

  return {
    success:
      "Your message has been sent to the editorial office. A copy has been recorded and we will respond by email.",
  };
}
