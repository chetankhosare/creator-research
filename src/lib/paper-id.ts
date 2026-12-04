import type { Prisma } from "@prisma/client";

/**
 * Atomically allocates the next registration ID for the current year, e.g.
 * CR-2026-000001. Must be called inside a transaction.
 */
export async function allocatePaperId(tx: Prisma.TransactionClient) {
  const year = new Date().getFullYear();
  const counter = await tx.paperIdCounter.upsert({
    where: { year },
    create: { year, lastValue: 1 },
    update: { lastValue: { increment: 1 } },
  });
  return `CR-${year}-${String(counter.lastValue).padStart(6, "0")}`;
}
