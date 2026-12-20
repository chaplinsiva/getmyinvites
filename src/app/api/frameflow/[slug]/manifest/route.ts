import { NextResponse } from "next/server";
import {
  fetchR2TemplateText,
  getR2PublicBaseUrl,
  sanitizeSlug,
} from "@/lib/frameflow";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await context.params;
  const slug = sanitizeSlug(rawSlug);
  if (!slug) {
    return NextResponse.json({ error: "Invalid template slug" }, { status: 400 });
  }

  const key = `templates/${slug}/manifest.json`;
  const result = await fetchR2TemplateText(key);

  if (!result) {
    return NextResponse.json(
      { error: `Frameflow manifest not found in R2 at ${key}` },
      { status: 404 }
    );
  }

  try {
    const manifest = JSON.parse(result.text);
    const publicBase = getR2PublicBaseUrl();
    const assetBase = publicBase ? `${publicBase}/templates/${slug}` : "";
    return NextResponse.json({
      slug,
      manifest,
      assetBase,
      source: result.source,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid manifest.json format in R2" },
      { status: 502 }
    );
  }
}
