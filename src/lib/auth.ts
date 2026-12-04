import "server-only";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthTokenType, Role, User, UserProfile } from "@prisma/client";
import { prisma } from "./db";
import { dashboardPathFor } from "./constants";

const SESSION_COOKIE = "cr_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type SessionUser = User & { profile: UserProfile | null };

export function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 11);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function randomToken() {
  return crypto.randomBytes(32).toString("hex");
}

export async function createSession(userId: string) {
  const raw = randomToken();
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  await prisma.session.create({
    data: {
      tokenHash: sha256(raw),
      userId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      ip: forwarded ? forwarded.split(",")[0]?.trim().slice(0, 64) : null,
      userAgent: hdrs.get("user-agent")?.slice(0, 250) ?? null,
    },
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, raw, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function destroySession() {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (raw) {
    await prisma.session.deleteMany({ where: { tokenHash: sha256(raw) } });
  }
  store.delete(SESSION_COOKIE);
}

/** Returns the signed-in user (including suspended accounts, for messaging). */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(raw) },
    include: { user: { include: { profile: true } } },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => null);
    return null;
  }
  if (session.user.status === "SUSPENDED" || session.user.status === "DEACTIVATED") {
    return null;
  }
  return session.user;
}

/** Returns the signed-in user if their email is verified and account is active. */
export async function getActiveUser(): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  if (user.status !== "ACTIVE") return null;
  return user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "PENDING_VERIFICATION") {
    redirect("/verify-email?pending=1");
  }
  return user;
}

export async function requireActiveUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status !== "ACTIVE") redirect("/login?error=suspended");
  return user;
}

export async function requireRole(roles: Role[]): Promise<SessionUser> {
  const user = await requireActiveUser();
  if (!roles.includes(user.role)) redirect(dashboardPathFor(user.role));
  return user;
}

export const requireResearcher = () => requireRole(["RESEARCHER", "ADMIN", "MODERATOR"]);
export const requireStaff = () => requireRole(["ADMIN", "MODERATOR"]);
export const requireModerator = () => requireRole(["MODERATOR"]);

/** Landing page for a signed-in account, factoring in pending admin applications. */
export async function landingPathForUser(user: SessionUser) {
  if (user.role === "MODERATOR" || user.role === "ADMIN") return dashboardPathFor(user.role);
  const application = await prisma.adminAccessApplication.findFirst({
    where: { applicantUserId: user.id },
    orderBy: { createdAt: "desc" },
  });
  if (application && application.status !== "APPROVED") {
    return "/admin-application";
  }
  return "/dashboard";
}

export async function issueAuthToken(
  userId: string,
  type: AuthTokenType,
  ttlMs: number,
) {
  const raw = randomToken();
  await prisma.authToken.create({
    data: {
      tokenHash: sha256(raw),
      type,
      userId,
      expiresAt: new Date(Date.now() + ttlMs),
    },
  });
  return raw;
}

export async function consumeAuthToken(raw: string, type: AuthTokenType) {
  const token = await prisma.authToken.findUnique({
    where: { tokenHash: sha256(raw) },
    include: { user: true },
  });
  if (!token || token.type !== type) return null;
  if (token.usedAt || token.expiresAt.getTime() < Date.now()) return null;
  await prisma.authToken.update({
    where: { id: token.id },
    data: { usedAt: new Date() },
  });
  return token.user;
}

export function appUrl(path = "") {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}

export function clientIp(headersList: Headers) {
  const forwarded = headersList.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0]?.trim() ?? "unknown" : "unknown";
}
