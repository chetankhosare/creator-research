import "server-only";

import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { FileKind } from "@prisma/client";

export type StorageArea = "manuscripts" | "publications" | "certificates";

export const MAX_UPLOAD_BYTES =
  Math.max(1, Number(process.env.MAX_UPLOAD_MB || 15)) * 1024 * 1024;

const ALLOWED = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

export type AllowedExtension = keyof typeof ALLOWED;

export function storageRoot(area: StorageArea) {
  const base = process.env.STORAGE_DIR || path.join(process.cwd(), "storage");
  return path.join(base, area);
}

export function areaForKind(kind: FileKind): StorageArea {
  if (kind === "PUBLICATION") return "publications";
  if (kind === "CERTIFICATE") return "certificates";
  return "manuscripts";
}

export type StoredFileMeta = {
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
};

/** Validates a browser File by extension AND magic bytes, then stores it privately. */
export async function storeUpload(
  file: File,
  area: StorageArea = "manuscripts",
): Promise<{ ok: true; meta: StoredFileMeta } | { ok: false; error: string }> {
  if (!file || typeof file === "string" || file.size === 0) {
    return { ok: false, error: "Please attach a manuscript file." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: `File is too large. Maximum allowed size is ${Math.round(
        MAX_UPLOAD_BYTES / (1024 * 1024),
      )} MB.`,
    };
  }

  const originalName = file.name.replace(/[\\/:*?"<>|]/g, "_").slice(0, 200);
  const ext = path.extname(originalName).toLowerCase();
  if (!(ext in ALLOWED)) {
    return { ok: false, error: "Only PDF (.pdf) and Word (.docx) files are accepted." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (ext === ".pdf" && buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    return { ok: false, error: "The file does not appear to be a valid PDF document." };
  }
  if (ext === ".docx" && buffer.subarray(0, 4).toString("hex") !== "504b0304") {
    return { ok: false, error: "The file does not appear to be a valid DOCX document." };
  }

  const storedName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const folder = storageRoot(area);
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, storedName), buffer);

  return {
    ok: true,
    meta: {
      originalName,
      storedName,
      mimeType: ALLOWED[ext as AllowedExtension],
      sizeBytes: buffer.byteLength,
      sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
    },
  };
}

export async function storeGenerated(
  buffer: Uint8Array,
  area: StorageArea,
  extension = ".pdf",
) {
  const storedName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
  const folder = storageRoot(area);
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, storedName), buffer);
  return {
    storedName,
    sizeBytes: buffer.byteLength,
    sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
  };
}

export async function readStored(area: StorageArea, storedName: string) {
  // Defend against path traversal: stored names never contain separators.
  if (storedName.includes("/") || storedName.includes("\\") || storedName.includes("..")) {
    throw new Error("Invalid storage reference");
  }
  return fs.readFile(path.join(storageRoot(area), storedName));
}

export async function deleteStored(area: StorageArea, storedName: string) {
  try {
    await fs.unlink(path.join(storageRoot(area), storedName));
  } catch {
    // ignore missing files
  }
}
