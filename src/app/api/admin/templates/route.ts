import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const slug = String(body.slug || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-");
    const name = String(body.name || "").trim();

    if (!slug || !name) {
      return NextResponse.json(
        { error: "Both slug and name are required." },
        { status: 400 }
      );
    }

    const row = {
      slug,
      name,
      description: body.description ? String(body.description) : null,
      r2_path: body.r2_path ? String(body.r2_path) : `templates/${slug}`,
      thumbnail_url: body.thumbnail_url ? String(body.thumbnail_url) : null,
      preview_url: body.preview_url ? String(body.preview_url) : null,
      source_url: body.source_url ? String(body.source_url) : null,
      engine: body.engine ? String(body.engine) : "frameflow-html-v1",
      aspect_ratio: body.aspect_ratio ? String(body.aspect_ratio) : "9:16",
      duration: body.duration ? String(body.duration) : null,
      price: Number(body.price ?? 99),
      is_active: body.is_active !== false,
      category_id: body.category_id || null,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await auth.adminDb
      .from("templates")
      .insert(row)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ template: data });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create template" },
      { status: 500 }
    );
  }
}
