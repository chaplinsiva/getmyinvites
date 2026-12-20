import crypto from "crypto";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { r2Client } from "@/utils/cloudflare/r2";

export interface FrameflowTemplateSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  r2_path: string;
  thumbnail_url: string | null;
  preview_url?: string | null;
  source_url?: string | null;
  engine?: string;
  aspect_ratio?: string;
  duration?: string | null;
  price: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface FrameflowManifest {
  engine?: string;
  id?: string;
  name?: string;
  description?: string;
  category?: string;
  htmlUrl?: string;
  canvasId?: string;
  sliderId?: string;
  sliderMode?: "frames" | "seconds";
  previewTimestamp?: number;
  composition?: {
    width?: number;
    height?: number;
    fps?: number;
    duration?: number;
  };
  audio?: {
    url?: string;
  };
}

export interface FrameflowControlSchema {
  key: string;
  label: string;
  kind: "text" | "textarea" | "select" | "checkbox" | "range" | "number" | "color" | "file";
  value: string | number | boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: { label: string; value: string }[];
}

export interface FrameflowSceneSchema {
  selector: string;
  index: number;
  label: string;
  active: boolean;
}

export interface FrameflowSchema {
  slug: string;
  duration: number;
  fps: number;
  currentTime: number;
  controls: FrameflowControlSchema[];
  scenes: FrameflowSceneSchema[];
}

const DEFAULT_BUCKET = "makemyinvites";

export function getR2BucketName(): string {
  return (process.env.CLOUDFLARE_R2_BUCKET_NAME || DEFAULT_BUCKET).trim();
}

export function getR2PublicBaseUrl(): string {
  const explicit = (process.env.R2_PUBLIC_URL || "").trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || "").trim();
  if (accountId) return `https://pub-${accountId}.r2.dev`;
  return "";
}

/**
 * Sanitize a template slug to prevent path traversal in R2 keys.
 */
export function sanitizeSlug(raw: string): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "");
}

/**
 * Read a text file from Cloudflare R2 (`templates/<slug>/<file>`),
 * using the authenticated S3 client first and falling back to R2_PUBLIC_URL.
 */
export async function fetchR2TemplateText(
  r2Key: string
): Promise<{ text: string; source: "r2-sdk" | "r2-public" } | null> {
  const bucket = getR2BucketName();
  const hasR2Creds =
    Boolean(process.env.CLOUDFLARE_ACCOUNT_ID) &&
    Boolean(process.env.CLOUDFLARE_R2_ACCESS_KEY_ID) &&
    Boolean(process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY);

  if (hasR2Creds) {
    try {
      const resp = await r2Client.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: r2Key,
        })
      );
      if (resp.Body) {
        const text = await resp.Body.transformToString("utf-8");
        return { text, source: "r2-sdk" };
      }
    } catch (err) {
      console.warn(`R2 SDK GetObject failed for ${r2Key}, trying public fallback:`, (err as Error)?.message);
    }
  }

  const publicBase = getR2PublicBaseUrl();
  if (publicBase) {
    try {
      const res = await fetch(`${publicBase}/${r2Key}`, { cache: "no-store" });
      if (res.ok) {
        const text = await res.text();
        return { text, source: "r2-public" };
      }
    } catch (err) {
      console.warn(`R2 public fetch failed for ${r2Key}:`, (err as Error)?.message);
    }
  }

  return null;
}

/**
 * Sign a short-lived HD render unlock token after Razorpay payment verification.
 */
export function signRenderUnlockToken(payload: {
  orderId: string;
  paymentId: string;
  slug?: string;
}): string {
  const secret = process.env.RAZORPAY_KEY_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "mmi-dev-secret";
  const exp = Date.now() + 2 * 60 * 60 * 1000; // 2 hours
  const data = JSON.stringify({
    orderId: payload.orderId,
    paymentId: payload.paymentId,
    slug: payload.slug || "*",
    exp,
  });
  const encoded = Buffer.from(data, "utf-8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyRenderUnlockToken(
  token: string,
  expectedSlug?: string
): { valid: boolean; orderId?: string; paymentId?: string } {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 2) return { valid: false };
    const [encoded, sig] = parts;
    const secret = process.env.RAZORPAY_KEY_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "mmi-dev-secret";
    const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
    if (sig !== expectedSig) return { valid: false };
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
    if (!parsed.exp || Date.now() > Number(parsed.exp)) return { valid: false };
    if (expectedSlug && parsed.slug && parsed.slug !== "*" && parsed.slug !== expectedSlug) {
      return { valid: false };
    }
    return { valid: true, orderId: parsed.orderId, paymentId: parsed.paymentId };
  } catch {
    return { valid: false };
  }
}

/**
 * Injected into Frameflow `template.html` when rendered inside MakeMyInvites Easy Editor.
 * Enables:
 *  - Full-bleed canvas-only mode (no studio shell, no local export buttons)
 *  - Client-side HD 1080p watermark-free MP4 rendering via WebCodecs + Mp4Muxer
 *    (unlocked ONLY after verified Razorpay payment)
 *  - Clean `MediaRecorder` WebM fallback if WebCodecs is unavailable
 */
export function buildMakeMyInvitesClientRenderBridge(meta: {
  slug: string;
  canvasId?: string;
  sliderId?: string;
  sliderMode?: "frames" | "seconds";
  fps?: number;
  duration?: number;
}): string {
  const canvasSelector = meta.canvasId ? `#${meta.canvasId}` : "canvas";
  const canvasOnlyStyle = `<style id="mmi-canvas-only-style">
html, body {
  margin: 0 !important;
  padding: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  overflow: hidden !important;
  background: #09070a !important;
}
body > *:not(canvas) {
  visibility: hidden !important;
  pointer-events: none !important;
}
body * {
  visibility: hidden !important;
}
${canvasSelector}, canvas:first-of-type {
  visibility: visible !important;
  opacity: 1 !important;
  pointer-events: none !important;
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  max-width: 100vw !important;
  max-height: 100vh !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  object-fit: contain !important;
  background: #09070a !important;
  z-index: 2147483640 !important;
}
header, nav, footer, aside, .sidebar, .controls, .toolbar, .tools, #templates, #export, #save, #saveLav, #tvSave, #mcSave, #bdSave, #thSave {
  display: none !important;
}
</style>`;
  return `${canvasOnlyStyle}
<script>
(function() {
  const MMI_META = ${JSON.stringify(meta)};

  function getExportInfo() {
    if (typeof window.__celiteExportInfo === "function") {
      return window.__celiteExportInfo();
    }
    const canvas = (MMI_META.canvasId && document.getElementById(MMI_META.canvasId)) || document.querySelector("canvas");
    const fps = MMI_META.fps || 30;
    const duration = MMI_META.duration || 8;
    return {
      canvasId: canvas ? canvas.id : "",
      width: canvas ? canvas.width : 1920,
      height: canvas ? canvas.height : 1080,
      fps,
      totalFrames: Math.max(1, Math.round(fps * duration))
    };
  }

  async function seekFrame(frameIdx, fps) {
    if (typeof window.__celiteSeekFrame === "function") {
      await window.__celiteSeekFrame(frameIdx);
      return;
    }
    const slider = MMI_META.sliderId ? document.getElementById(MMI_META.sliderId) : null;
    if (slider) {
      slider.value = MMI_META.sliderMode === "seconds"
        ? String((frameIdx / fps).toFixed(3))
        : String(frameIdx);
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    }
    await new Promise(function(r) { requestAnimationFrame(function() { requestAnimationFrame(r); }); });
  }

  window.addEventListener("message", function(ev) {
    const msg = ev.data;
    if (!msg || typeof msg !== "object" || msg.type !== "mmi:render_hd") return;
    const replyTarget = ev.source || window.parent;
    const requestId = msg.requestId;

    if (!msg.renderToken) {
      replyTarget.postMessage({
        type: "mmi:render_hd_error",
        requestId,
        error: "Payment verification required before exporting HD video."
      }, "*");
      return;
    }

    (async function() {
      try {
        const info = getExportInfo();
        const srcCanvas = (info.canvasId && document.getElementById(info.canvasId)) || document.querySelector("canvas");
        if (!srcCanvas) throw new Error("Template canvas not found.");

        const outW = Math.max(2, Math.floor((srcCanvas.width || info.width || 1920) / 2) * 2);
        const outH = Math.max(2, Math.floor((srcCanvas.height || info.height || 1080) / 2) * 2);
        const outFps = Math.min(Math.max(15, Number(info.fps || 30)), 60);
        const totalFrames = Math.max(1, Number(info.totalFrames || Math.round(outFps * (MMI_META.duration || 8))));

        // Preferred path: WebCodecs H.264 + Mp4Muxer (crisp, fast, universal MP4)
        if (typeof VideoEncoder !== "undefined" && typeof Mp4Muxer !== "undefined") {
          const off = document.createElement("canvas");
          off.width = outW;
          off.height = outH;
          const ctx = off.getContext("2d");

          const target = new Mp4Muxer.ArrayBufferTarget();
          const mux = new Mp4Muxer.Muxer({
            target,
            video: { codec: "avc", width: outW, height: outH, frameRate: outFps },
            fastStart: "in-memory"
          });

          let encErr = null;
          const codecCandidates = ["avc1.640028", "avc1.4d002a", "avc1.42001f"];
          let selectedCodec = "avc1.42001f";
          if (typeof VideoEncoder.isConfigSupported === "function") {
            for (const c of codecCandidates) {
              try {
                const sup = await VideoEncoder.isConfigSupported({
                  codec: c,
                  width: outW,
                  height: outH,
                  bitrate: 6000000,
                  framerate: outFps
                });
                if (sup && sup.supported) { selectedCodec = c; break; }
              } catch {}
            }
          }

          const enc = new VideoEncoder({
            output: function(chunk, meta) { mux.addVideoChunk(chunk, meta); },
            error: function(e) { encErr = e; }
          });
          enc.configure({
            codec: selectedCodec,
            width: outW,
            height: outH,
            bitrate: 6000000,
            framerate: outFps,
            avc: { format: "avc" }
          });

          const frameDurUs = Math.round(1000000 / outFps);
          for (let i = 0; i < totalFrames; i++) {
            if (encErr) throw encErr;
            await seekFrame(i, outFps);
            ctx.clearRect(0, 0, outW, outH);
            ctx.drawImage(srcCanvas, 0, 0, outW, outH);

            const vf = new VideoFrame(off, { timestamp: i * frameDurUs, duration: frameDurUs });
            enc.encode(vf, { keyFrame: i % outFps === 0 });
            vf.close();

            while (enc.encodeQueueSize > 6 && !encErr) {
              await new Promise(function(r) { setTimeout(r, 4); });
            }
            if (i % 4 === 0 || i === totalFrames - 1) {
              replyTarget.postMessage({
                type: "mmi:render_hd_progress",
                requestId,
                progress: Math.round(((i + 1) / totalFrames) * 100)
              }, "*");
            }
          }

          await enc.flush();
          if (enc.state !== "closed") enc.close();
          mux.finalize();
          const buf = target.buffer;
          replyTarget.postMessage({
            type: "mmi:render_hd_done",
            requestId,
            buffer: buf,
            mimeType: "video/mp4",
            ext: "mp4"
          }, "*", [buf]);
          return;
        }

        // Fallback path: MediaRecorder (WebM) for browsers without WebCodecs
        if (typeof srcCanvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
          throw new Error("Your browser does not support client-side video export. Please use Chrome or Edge.");
        }

        const stream = srcCanvas.captureStream(outFps);
        const preferredMime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : "video/webm";
        const recorder = new MediaRecorder(stream, {
          mimeType: preferredMime,
          videoBitsPerSecond: 6000000
        });
        const chunks = [];
        recorder.ondataavailable = function(e) {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        const stopped = new Promise(function(resolve) { recorder.onstop = resolve; });
        recorder.start();

        const frameMs = 1000 / outFps;
        for (let i = 0; i < totalFrames; i++) {
          await seekFrame(i, outFps);
          await new Promise(function(r) { setTimeout(r, Math.max(8, frameMs * 0.8)); });
          if (i % 5 === 0 || i === totalFrames - 1) {
            replyTarget.postMessage({
              type: "mmi:render_hd_progress",
              requestId,
              progress: Math.round(((i + 1) / totalFrames) * 100)
            }, "*");
          }
        }
        recorder.stop();
        await stopped;
        const blob = new Blob(chunks, { type: "video/webm" });
        const buf = await blob.arrayBuffer();
        replyTarget.postMessage({
          type: "mmi:render_hd_done",
          requestId,
          buffer: buf,
          mimeType: "video/webm",
          ext: "webm"
        }, "*", [buf]);
      } catch (err) {
        replyTarget.postMessage({
          type: "mmi:render_hd_error",
          requestId,
          error: String(err && err.message ? err.message : err)
        }, "*");
      }
    })();
  });
})();
</script>`;
}

/**
 * Inject the MakeMyInvites client-side render bridge into a Frameflow `template.html`.
 */
export function injectRenderBridge(
  html: string,
  meta: {
    slug: string;
    canvasId?: string;
    sliderId?: string;
    sliderMode?: "frames" | "seconds";
    fps?: number;
    duration?: number;
  }
): string {
  const bridge = buildMakeMyInvitesClientRenderBridge(meta);
  // Inject canvas-only CSS early in <head> to prevent any flash of internal template UI
  const headStyle = `<style id="mmi-canvas-early">html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#09070a!important}body *{visibility:hidden!important}canvas{visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;object-fit:contain!important;background:#09070a!important;z-index:2147483640!important}</style>`;
  // Templates read these flags once during initialization to enable timeline updates.
  const init = `<script>window.__CELITE_CANVAS_ONLY=true;window.__CELITE_EDITOR=true;</script>${headStyle}`;
  const head = /<head(?:\s[^>]*)?>/i;
  const out = head.test(html) ? html.replace(head, match => match + init) : init + html;
  if (out.includes("</body>")) {
    return out.replace("</body>", `${bridge}\n</body>`);
  }
  if (out.includes("</html>")) {
    return out.replace("</html>", `${bridge}\n</html>`);
  }
  return `${out}\n${bridge}`;
}
