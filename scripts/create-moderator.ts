/**
 * Authorized one-time moderator provisioning.
 *
 *   npm run create-moderator
 *
 * Reads MODERATOR_NAME, MODERATOR_EMAIL and MODERATOR_PASSWORD from the
 * environment. This is the only supported path (together with the protected
 * /setup screen) for creating a moderator; public registration never can.
 */

import "dotenv/config";

import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.MODERATOR_EMAIL || "").trim().toLowerCase();
  const password = process.env.MODERATOR_PASSWORD || "";
  const name = (process.env.MODERATOR_NAME || "Creator Research Moderator").trim();

  if (!email || !email.includes("@")) {
    throw new Error("Set MODERATOR_EMAIL to a valid email address.");
  }
  if (password.length < 10 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error(
      "Set MODERATOR_PASSWORD with at least 10 characters including upper case, lower case and a number.",
    );
  }

  const existingModerator = await prisma.user.findFirst({ where: { role: "MODERATOR" } });
  if (existingModerator && existingModerator.email !== email) {
    throw new Error(
      `A moderator already exists (${existingModerator.email}). Remove FORCE-style changes manually; provisioning is limited to the first moderator.`,
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: "MODERATOR",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
    },
    create: {
      email,
      name,
      passwordHash,
      role: "MODERATOR",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      profile: { create: { designation: "Moderator" } },
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "moderator.provisioned",
      entityType: "User",
      entityId: user.id,
      metadata: { source: "create-moderator script" },
    },
  });

  console.log(`Moderator ready: ${user.email}`);
}

main()
  .catch((error) => {
    console.error(`\n${error instanceof Error ? error.message : error}\n`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
