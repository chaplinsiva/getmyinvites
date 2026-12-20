import { NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { r2Client } from "@/utils/cloudflare/r2";
import {
  fetchR2TemplateText,
  getR2BucketName,
  getR2PublicBaseUrl,
  sanitizeSlug,
  type FrameflowManifest,
} from "@/lib/frameflow";

function getAudioContentType(key: string): string {
  const lower = key.toLowerCase();
  if (lower.endsWith(".m4a") || lower.endsWith(".aac") || lower.endsWith(".mp4")) {
    return "audio/mp4";
  }
  if (lower.endsWith(".mp3")) return "audio/mpeg";
  if (lower.endsWith(".wav")) return "audio/wav";
  if (lower.endsWith(".ogg")) return "audio/ogg";
  return "application/octet-stream";
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await context.params;
  const slug = sanitizeSlug(rawSlug);
  if (!slug) {
    return new NextResponse("Invalid slug", { status: 400 });
  }

  const manifestResult = await fetchR2TemplateText(`templates/${slug}/manifest.json`);
  if (!manifestResult) {
    return new NextResponse("Manifest not found", { status: 404 });
  }

  let manifest: FrameflowManifest = {};
  try {
    manifest = JSON.parse(manifestResult.text);
  } catch {
    return new NextResponse("Invalid manifest", { status: 502 });
  }

  const rawAudioUrl = manifest.audio?.url?.trim();
  if (!rawAudioUrl) {
    return new NextResponse("No audio track configured for this template", { status: 404 });
  }

  // If manifest already has an absolute URL, redirect directly
  if (/^https?:\/\//i.test(rawAudioUrl)) {
    return NextResponse.redirect(rawAudioUrl, 302);
  }

  const audioKey = `templates/${slug}/${rawAudioUrl.replace(/^\/+/, "")}`;
  const contentType = getAudioContentType(audioKey);
  const rangeHeader = request.headers.get("range") || undefined;

  const hasR2Creds =
    Boolean(process.env.CLOUDFLARE_ACCOUNT_ID) &&
    Boolean(process.env.CLOUDFLARE_R2_ACCESS_KEY_ID) &&
    Boolean(process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY);

  if (hasR2Creds) {
    try {
      const resp = await r2Client.send(
        new GetObjectCommand({
          Bucket: getR2BucketName(),
          Key: audioKey,
          ...(rangeHeader ? { Range: rangeHeader } : {}),
        })
      );

      if (resp.Body) {
        const bytes = await resp.Body.transformToByteArray();
        const headers: Record<string, string> = {
          "Content-Type": resp.ContentType || contentType,
          "Accept-Ranges": "bytes",
          "Cache-Control": "public, max-age=86400",
        };
        if (resp.ContentLength != null) {
          headers["Content-Length"] = String(resp.ContentLength);
        }
        if (resp.ContentRange) {
          headers["Content-Range"] = resp.ContentRange;
        }
        return new NextResponse(Buffer.from(bytes), {
          status: resp.ContentRange ? 206 : 200,
          headers,
        });
      }
    } catch (err) {
      console.warn(`R2 audio fetch failed for ${audioKey}:`, (err as Error)?.message);
    }
  }

  const publicBase = getR2PublicBaseUrl();
  if (publicBase) {
    return NextResponse.redirect(`${publicBase}/${audioKey}`, 302);
  }

  return new NextResponse("Audio file not found", { status: 404 });
}
