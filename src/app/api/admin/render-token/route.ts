import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { signRenderUnlockToken } from "@/lib/frameflow";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let slug = "*";
  try {
    const body = await request.json();
    if (body?.slug) slug = String(body.slug).trim();
  } catch {
    // Allow empty body
  }

  const renderToken = signRenderUnlockToken({
    orderId: `admin_test_${Date.now()}`,
    paymentId: `admin_${auth.user.id}`,
    slug,
  });

  return NextResponse.json({
    success: true,
    renderToken,
  });
}
