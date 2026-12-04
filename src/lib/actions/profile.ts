"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashPassword, requireActiveUser, verifyPassword } from "@/lib/auth";
import { fieldErrors, firstError, profileSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";

const PROFILE_PATHS = ["/dashboard/profile", "/admin/profile", "/moderator/profile"];

export async function updateProfileAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireActiveUser();

  const parsed = profileSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    institution: String(formData.get("institution") ?? ""),
    department: String(formData.get("department") ?? ""),
    country: String(formData.get("country") ?? ""),
    designation: String(formData.get("designation") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    orcid: String(formData.get("orcid") ?? ""),
    bio: String(formData.get("bio") ?? ""),
  });

  if (!parsed.success) {
    return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { name: data.name },
    });
    await tx.userProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        institution: data.institution || null,
        department: data.department || null,
        country: data.country || null,
        designation: data.designation || null,
        phone: data.phone || null,
        orcid: data.orcid || null,
        bio: data.bio || null,
      },
      update: {
        institution: data.institution || null,
        department: data.department || null,
        country: data.country || null,
        designation: data.designation || null,
        phone: data.phone || null,
        orcid: data.orcid || null,
        bio: data.bio || null,
      },
    });
  });

  await logAudit({
    actorId: user.id,
    action: "profile.updated",
    entityType: "User",
    entityId: user.id,
  });

  for (const path of PROFILE_PATHS) revalidatePath(path);
  return { success: "Your profile has been updated." };
}

export async function changePasswordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireActiveUser();
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword) return { error: "Enter your current password." };
  if (newPassword.length < 8) return { error: "Your new password must be at least 8 characters." };
  if (newPassword.length > 72) return { error: "Your new password must be 72 characters or fewer." };
  if (!/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return { error: "Include uppercase, lowercase and numeric characters in the new password." };
  }
  if (newPassword !== confirmPassword) return { error: "The new passwords do not match." };
  if (currentPassword === newPassword) {
    return { error: "Choose a new password that differs from your current password." };
  }

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) return { error: "Your current password is incorrect." };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(newPassword) },
  });

  await logAudit({
    actorId: user.id,
    action: "profile.password_changed",
    entityType: "User",
    entityId: user.id,
  });

  return { success: "Your password has been changed." };
}
