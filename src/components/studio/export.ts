import type { Stationery } from "@/lib/invitations";
import { canvasHeight, canvasWidth, loadFonts, paintText, type Lettering } from "./lettering";

function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob);
    else reject(new Error("Could not create the invitation image."));
  }, "image/png"));
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function exportImage(design: Stationery, layers: Lettering[], watermark: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser doesn’t support image export.");
  const image = new Image();
  image.src = design.art;
  await Promise.all([image.decode(), loadFonts(layers)]);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  paintText(ctx, layers);
  if (watermark) {
    ctx.save();
    ctx.rotate(-Math.PI / 7);
    ctx.font = '600 32px "DM Sans Variable", sans-serif';
    ctx.fillStyle = "rgba(110, 53, 46, .12)";
    ctx.strokeStyle = "rgba(255, 255, 255, .2)";
    for (let x = -940; x < 1450; x += 420) {
      for (let y = 0; y < 2600; y += 235) {
        ctx.strokeText("GETMYINVITES", x, y);
        ctx.fillText("GETMYINVITES", x, y);
      }
    }
    ctx.restore();
    ctx.fillStyle = "#411e2ac9";
    ctx.fillRect(0, canvas.height - 66, canvas.width, 66);
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = '500 26px "DM Sans Variable", sans-serif';
    ctx.fillText("Created with GetMyInvites.com", canvas.width / 2, canvas.height - 24);
  }
  download(await png(canvas), design.slug + (watermark ? "-preview" : "-hd") + ".png");
}

export async function exportVideo(design: Stationery, layers: Lettering[], progress: (value: number) => void) {
  if (!design.preview) throw new Error("This design doesn’t have a video.");
  const { FFmpeg } = await import("@ffmpeg/ffmpeg");
  const { fetchFile, toBlobURL } = await import("@ffmpeg/util");
  const ffmpeg = new FFmpeg();
  const urls: string[] = [];
  try {
    progress(5);
    urls.push(await toBlobURL("/ffmpeg/ffmpeg-core.js", "text/javascript"));
    urls.push(await toBlobURL("/ffmpeg/ffmpeg-core.wasm", "application/wasm"));
    await ffmpeg.load({ coreURL: urls[0], wasmURL: urls[1] });
    progress(15);
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not prepare the text overlay.");
    await loadFonts(layers);
    paintText(ctx, layers);
    await ffmpeg.writeFile("input.mp4", await fetchFile(design.preview));
    await ffmpeg.writeFile("overlay.png", await fetchFile(await png(canvas)));
    progress(25);
    ffmpeg.on("progress", e => {
      if (Number.isFinite(e.progress)) progress(Math.max(25, Math.min(98, Math.round(25 + e.progress * 73))));
    });
    const code = await ffmpeg.exec([
      "-i", "input.mp4", "-i", "overlay.png", "-filter_complex", "[0:v][1:v]overlay=0:0[v]",
      "-map", "[v]", "-map", "0:a?", "-c:a", "copy", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "output.mp4",
    ]);
    if (code !== 0) throw new Error("Video rendering failed.");
    const data = await ffmpeg.readFile("output.mp4");
    if (typeof data === "string" || !data.byteLength) throw new Error("The video file was empty.");
    download(new Blob([new Uint8Array(data)], { type: "video/mp4" }), design.slug + "-hd.mp4");
    progress(100);
  } finally {
    ffmpeg.terminate();
    urls.forEach(url => URL.revokeObjectURL(url));
  }
}
