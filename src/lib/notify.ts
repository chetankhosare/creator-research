import "server-only";

import type { NotificationKind } from "@prisma/client";
import { prisma } from "./db";

export async function notifyUser(input: {
  userId: string;
  title: string;
  body: string;
  link?: string;
  kind?: NotificationKind;
}) {
  try {
    await prisma.notification.create({
      data: {
        userId: input.userId,
        title: input.title,
        body: input.body,
        link: input.link ?? null,
        kind: input.kind ?? "SYSTEM",
      },
    });
  } catch (error) {
    console.error("[notify] failed", error);
  }
}

export async function notifyModerators(input: {
  title: string;
  body: string;
  link?: string;
}) {
  const moderators = await prisma.user.findMany({
    where: { role: "MODERATOR", status: "ACTIVE" },
    select: { id: true },
  });
  await Promise.all(
    moderators.map((moderator) =>
      notifyUser({
        userId: moderator.id,
        title: input.title,
        body: input.body,
        link: input.link,
        kind: "SYSTEM",
      }),
    ),
  );
}
