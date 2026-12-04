"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

export async function markAllNotificationsReadAction() {
  const user = await requireActiveUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/dashboard/notifications");
  revalidatePath("/dashboard");
}

export async function markNotificationReadAction(formData: FormData) {
  const user = await requireActiveUser();
  const id = String(formData.get("id") ?? "");
  if (id) {
    await prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { readAt: new Date() },
    });
  }
  revalidatePath("/dashboard/notifications");
  revalidatePath("/dashboard");
}

export async function clearReadNotificationsAction() {
  const user = await requireActiveUser();
  await prisma.notification.deleteMany({
    where: { userId: user.id, readAt: { not: null } },
  });
  revalidatePath("/dashboard/notifications");
}
