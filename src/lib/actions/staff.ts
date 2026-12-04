"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

/** Marks a contact message as read (available to administrators and the moderator). */
export async function markContactMessageReadAction(formData: FormData) {
  const staff = await requireStaff();
  const id = String(formData.get("id") ?? "");

  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) return;

  if (message.status === "NEW") {
    await prisma.contactMessage.update({
      where: { id },
      data: { status: "READ", handledById: staff.id },
    });
    await logAudit({
      actorId: staff.id,
      action: "contact_message.read",
      entityType: "ContactMessage",
      entityId: id,
    });
  }

  revalidatePath("/admin/messages");
  revalidatePath("/moderator/messages");
}
