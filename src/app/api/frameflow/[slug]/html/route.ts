import { NextResponse } from "next/server";
import {
  fetchR2TemplateText,
  injectRenderBridge,
  sanitizeSlug,
  type FrameflowManifest,
} from "@/lib/frameflow";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await context.params;
  const slug = sanitizeSlug(rawSlug);
  if (!slug) {
    return new NextResponse("Invalid template slug", { status: 400 });
  }

  const manifestResult = await fetchR2TemplateText(`templates/${slug}/manifest.json`);
  let manifest: FrameflowManifest = {};
  if (manifestResult) {
    try {
      manifest = JSON.parse(manifestResult.text);
    } catch {
      manifest = {};
    }
  }

  const rawHtmlFile = (manifest.htmlUrl || "template.html").split("?")[0].replace(/^\/+/, "");
  const htmlKey = `templates/${slug}/${rawHtmlFile}`;
  const htmlResult = await fetchR2TemplateText(htmlKey);

  if (!htmlResult) {
    return new NextResponse(`Template HTML not found in R2 at ${htmlKey}`, { status: 404 });
  }

  const injectedHtml = injectRenderBridge(htmlResult.text, {
    slug,
    canvasId: manifest.canvasId,
    sliderId: manifest.sliderId,
    sliderMode: manifest.sliderMode,
    fps: manifest.composition?.fps || 30,
    duration: manifest.composition?.duration || 8,
  });

  return new NextResponse(injectedHtml, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
