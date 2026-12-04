import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { areaForKind, readStored } from "@/lib/storage";

/**
 * Private file gateway. Manuscripts are available to their owner and staff;
 * publication PDFs and certificates become public only once the paper is published.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const file = await prisma.paperFile.findUnique({
    where: { id },
    include: {
      paper: {
        select: {
          id: true,
          status: true,
          researcherId: true,
          publication: { select: { id: true } },
        },
      },
    },
  });

  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const isPublishedDocument =
    (file.kind === "PUBLICATION" || file.kind === "CERTIFICATE") &&
    file.paper.status === "PUBLISHED" &&
    Boolean(file.paper.publication);

  let authorised = isPublishedDocument;

  if (!authorised) {
    const user = await getCurrentUser();
    if (user) {
      const staff = user.role === "ADMIN" || user.role === "MODERATOR";
      authorised = staff || file.paper.researcherId === user.id;
    }
  }

  if (!authorised) {
    return NextResponse.json({ error: "You do not have access to this file" }, { status: 403 });
  }

  let bytes: Buffer;
  try {
    bytes = await readStored(areaForKind(file.kind), file.storedName);
  } catch (error) {
    console.error("[files] read failed", error);
    return NextResponse.json({ error: "File could not be read" }, { status: 404 });
  }

  const download = new URL(request.url).searchParams.get("download") === "1";
  const safeName = file.originalName.replace(/["\\\r\n]/g, "_");

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isPublishedDocument
        ? "public, max-age=3600"
        : "private, no-store, max-age=0",
      "Content-Security-Policy": "frame-ancestors 'self'",
    },
  });
}
