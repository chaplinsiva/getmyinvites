import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const allowed: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    const stringFields = [
      "slug",
      "name",
      "description",
      "r2_path",
      "thumbnail_url",
      "preview_url",
      "source_url",
      "engine",
      "aspect_ratio",
      "duration",
      "category_id",
    ];
    for (const field of stringFields) {
      if (field in body) {
        allowed[field] = body[field] === "" ? null : body[field];
      }
    }
    if ("price" in body) allowed.price = Number(body.price ?? 0);
    if ("is_active" in body) allowed.is_active = Boolean(body.is_active);

    const { data, error } = await auth.adminDb
      .from("templates")
      .update(allowed)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ template: data });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update template" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const { error } = await auth.adminDb
    .from("templates")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ success: true });
}
