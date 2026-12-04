"use server";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  appUrl,
  consumeAuthToken,
  createSession,
  destroySession,
  hashPassword,
  issueAuthToken,
  verifyPassword,
} from "@/lib/auth";
import { emailTransportConfigured, sendTemplateEmail } from "@/lib/mail";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  fieldErrors,
  firstError,
  forgotPasswordSchema,
  loginSchema,
  registerAdminSchema,
  registerResearcherSchema,
  resetPasswordSchema,
} from "@/lib/validation";
import { dashboardPathFor } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";

async function requestIp() {
  const hdrs = await headers();
  return hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function devVerificationSuffix(token: string) {
  if (emailTransportConfigured()) return "";
  if (process.env.NODE_ENV === "production") return "";
  return `&dev=${encodeURIComponent(token)}`;
}

export async function registerAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await requestIp();
  const limit = checkRateLimit(`register:${ip}`, 8, 60 * 60 * 1000);
  if (!limit.ok) {
    return { error: "Too many registration attempts. Please try again later." };
  }

  const accountType = str(formData, "accountType");
  if (accountType === "MODERATOR" || accountType === "SUPER_ADMIN" || accountType === "ADMINISTRATOR") {
    return {
      error:
        "Moderator accounts cannot be created through public registration. Only authorised provisioning can establish moderator access.",
    };
  }
  if (accountType !== "RESEARCHER" && accountType !== "ADMIN") {
    return { error: "Select the type of account you are applying for." };
  }

  const common = {
    name: str(formData, "name"),
    email: str(formData, "email"),
    password: str(formData, "password"),
  };

  let parsedResearcher: z.infer<typeof registerResearcherSchema> | null = null;
  let parsedAdmin: z.infer<typeof registerAdminSchema> | null = null;

  if (accountType === "RESEARCHER") {
    const parsed = registerResearcherSchema.safeParse({
      accountType: "RESEARCHER",
      ...common,
      institution: str(formData, "institution"),
      department: str(formData, "department"),
      country: str(formData, "country"),
      designation: str(formData, "designation"),
    });
    if (!parsed.success) {
      return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
    }
    parsedResearcher = parsed.data;
  } else {
    const parsed = registerAdminSchema.safeParse({
      accountType: "ADMIN",
      ...common,
      organization: str(formData, "organization"),
      designation: str(formData, "designation"),
      applicationReason: str(formData, "applicationReason"),
      additionalInformation: str(formData, "additionalInformation"),
    });
    if (!parsed.success) {
      return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
    }
    parsedAdmin = parsed.data;
  }

  const payload = parsedResearcher ?? parsedAdmin!;
  const existing = await prisma.user.findUnique({ where: { email: payload.email } });
  if (existing) {
    return {
      error: "An account with this email address already exists.",
      fieldErrors: { email: "This email address is already registered." },
    };
  }

  const passwordHash = await hashPassword(payload.password);

  let user;
  try {
    user = await prisma.user.create({
      data: {
        email: payload.email,
        name: payload.name,
        passwordHash,
        role: "RESEARCHER",
        status: "PENDING_VERIFICATION",
        profile: {
          create: parsedResearcher
            ? {
                institution: parsedResearcher.institution,
                department: parsedResearcher.department || null,
                country: parsedResearcher.country,
                designation:
                  parsedResearcher.designation && parsedResearcher.designation !== "Other"
                    ? parsedResearcher.designation
                    : null,
              }
            : {
                institution: parsedAdmin!.organization,
                designation: parsedAdmin!.designation,
              },
        },
      },
    });
  } catch {
    return { error: "We could not create your account. Please try again." };
  }

  if (parsedAdmin) {
    await prisma.adminAccessApplication.create({
      data: {
        applicantUserId: user.id,
        organization: parsedAdmin.organization,
        designation: parsedAdmin.designation,
        applicationReason: parsedAdmin.applicationReason,
        additionalInformation: parsedAdmin.additionalInformation || null,
        status: "PENDING",
      },
    });

    await sendTemplateEmail({
      to: user.email,
      templateKey: "admin_application_received",
      variables: {
        name: user.name,
        statusUrl: appUrl("/admin-application"),
      },
      userId: user.id,
      dedupeKey: `admin-application-received:${user.id}`,
    });
  }

  const token = await issueAuthToken(user.id, "EMAIL_VERIFICATION", 24 * 60 * 60 * 1000);
  const verifyUrl = appUrl(`/api/verify-email?token=${token}`);

  await sendTemplateEmail({
    to: user.email,
    templateKey: "verify_email",
    variables: {
      name: user.name,
      verifyUrl,
      expiresIn: "24 hours",
    },
    userId: user.id,
  });

  await logAudit({
    actorId: user.id,
    action: parsedAdmin ? "auth.admin_application_registered" : "auth.researcher_registered",
    entityType: "User",
    entityId: user.id,
    metadata: { accountType },
  });

  redirect(
    `/verify-email?sent=1&email=${encodeURIComponent(user.email)}${devVerificationSuffix(token)}`,
  );
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await requestIp();
  const parsed = loginSchema.safeParse({
    email: str(formData, "email"),
    password: str(formData, "password"),
  });
  if (!parsed.success) {
    return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const limit = checkRateLimit(`login:${ip}:${parsed.data.email}`, 10, 15 * 60 * 1000);
  if (!limit.ok) {
    return { error: "Too many sign-in attempts. Please wait a few minutes and try again." };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "Invalid email address or password." };
  }

  if (user.status === "PENDING_VERIFICATION") {
    return {
      error:
        "Your email address has not been verified yet. Check your inbox for the verification link, or request a new one below.",
    };
  }
  if (user.status === "SUSPENDED") {
    return { error: "This account is currently suspended. Please contact the editorial office." };
  }
  if (user.status === "DEACTIVATED") {
    return { error: "This account has been deactivated. Please contact the editorial office." };
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);

  if (user.role === "RESEARCHER") {
    const application = await prisma.adminAccessApplication.findFirst({
      where: { applicantUserId: user.id },
      orderBy: { createdAt: "desc" },
    });
    if (application && application.status !== "APPROVED") {
      redirect("/admin-application");
    }
  }

  redirect(dashboardPathFor(user.role));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function resendVerificationAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = z.string().trim().toLowerCase().email().safeParse(str(formData, "email"));
  if (!parsed.success) {
    return { error: "Enter the email address used to register." };
  }
  const ip = await requestIp();
  const limit = checkRateLimit(`resend:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.ok) {
    return { error: "Too many requests. Please wait before requesting another email." };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data } });
  if (user && user.status === "PENDING_VERIFICATION") {
    const token = await issueAuthToken(user.id, "EMAIL_VERIFICATION", 24 * 60 * 60 * 1000);
    await sendTemplateEmail({
      to: user.email,
      templateKey: "verify_email",
      variables: {
        name: user.name,
        verifyUrl: appUrl(`/api/verify-email?token=${token}`),
        expiresIn: "24 hours",
      },
      userId: user.id,
    });
    const dev = emailTransportConfigured() || process.env.NODE_ENV === "production"
      ? undefined
      : appUrl(`/api/verify-email?token=${token}`);
    return {
      success: "If this account is awaiting verification, a new verification email has been sent.",
      devLink: dev,
    };
  }

  return {
    success: "If this account is awaiting verification, a new verification email has been sent.",
  };
}

export async function forgotPasswordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({ email: str(formData, "email") });
  if (!parsed.success) {
    return { error: firstError(parsed.error) };
  }
  const ip = await requestIp();
  const limit = checkRateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.ok) {
    return { error: "Too many reset requests. Please wait before trying again." };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  let devLink: string | undefined;

  if (user && user.status !== "DEACTIVATED") {
    const token = await issueAuthToken(user.id, "PASSWORD_RESET", 60 * 60 * 1000);
    const resetUrl = appUrl(`/reset-password?token=${token}`);
    await sendTemplateEmail({
      to: user.email,
      templateKey: "password_reset",
      variables: { name: user.name, resetUrl, expiresIn: "1 hour" },
      userId: user.id,
    });
    if (!emailTransportConfigured() && process.env.NODE_ENV !== "production") {
      devLink = resetUrl;
    }
  }

  return {
    success:
      "If an account exists for that email address, password reset instructions have been sent.",
    devLink,
  };
}

export async function resetPasswordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: str(formData, "token"),
    password: str(formData, "password"),
    confirmPassword: str(formData, "confirmPassword"),
  });
  if (!parsed.success) {
    return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }
  const ip = await requestIp();
  const limit = checkRateLimit(`reset:${ip}`, 10, 30 * 60 * 1000);
  if (!limit.ok) {
    return { error: "Too many attempts. Please try again later." };
  }

  const user = await consumeAuthToken(parsed.data.token, "PASSWORD_RESET");
  if (!user) {
    return { error: "This password reset link is invalid or has expired." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  });
  await prisma.session.deleteMany({ where: { userId: user.id } });
  await logAudit({
    actorId: user.id,
    action: "auth.password_reset",
    entityType: "User",
    entityId: user.id,
  });

  redirect("/login?reset=1");
}

export async function setupModeratorAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await requestIp();
  const limit = checkRateLimit(`setup:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return { error: "Too many attempts. Please try again later." };
  }

  const expectedToken = process.env.MODERATOR_SETUP_TOKEN || "";
  const suppliedToken = str(formData, "setupToken");
  if (!expectedToken) {
    return {
      error:
        "Moderator setup is not configured. Set MODERATOR_SETUP_TOKEN in the environment, or use the create-moderator script.",
    };
  }
  const supplied = Buffer.from(suppliedToken);
  const expected = Buffer.from(expectedToken);
  if (
    supplied.length !== expected.length ||
    !crypto.timingSafeEqual(supplied, expected)
  ) {
    return { error: "Invalid setup token." };
  }

  const existingModerator = await prisma.user.findFirst({ where: { role: "MODERATOR" } });
  if (existingModerator) {
    return { error: "Moderator setup has already been completed for this platform." };
  }

  const schema = z.object({
    name: z.string().trim().min(2, "Enter your full name").max(120),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    password: z
      .string()
      .min(10, "Use at least 10 characters")
      .regex(/[A-Z]/, "Include an uppercase letter")
      .regex(/[a-z]/, "Include a lowercase letter")
      .regex(/[0-9]/, "Include a number"),
  });
  const parsed = schema.safeParse({
    name: str(formData, "name"),
    email: str(formData, "email"),
    password: str(formData, "password"),
  });
  if (!parsed.success) {
    return { error: firstError(parsed.error), fieldErrors: fieldErrors(parsed.error) };
  }

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash: await hashPassword(parsed.data.password),
      role: "MODERATOR",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      profile: { create: { designation: "Moderator" } },
    },
  });

  await logAudit({
    actorId: user.id,
    action: "moderator.provisioned",
    entityType: "User",
    entityId: user.id,
    metadata: { source: "protected setup screen" },
  });

  redirect("/login?setup=1");
}
