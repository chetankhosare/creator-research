import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/verification";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";

  if (!token) {
    return NextResponse.redirect(new URL("/verify-email", url));
  }

  const result = await verifyEmailToken(token);

  if (result.ok) {
    return NextResponse.redirect(new URL("/verify-email?verified=1", url));
  }

  return NextResponse.redirect(
    new URL(`/verify-email?error=${encodeURIComponent(result.error)}`, url),
  );
}
