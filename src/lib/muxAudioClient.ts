"use client";

import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoaded = false;

async function getLoadedFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegLoaded) return ffmpegInstance;
  const ffmpeg = new FFmpeg();
  await ffmpeg.load({
    coreURL: "/ffmpeg/ffmpeg-core.js",
    wasmURL: "/ffmpeg/ffmpeg-core.wasm",
  });
  ffmpegInstance = ffmpeg;
  ffmpegLoaded = true;
  return ffmpeg;
}

/**
 * Muxes a template's audio track (e.g. `/api/frameflow/<slug>/audio`) into the
 * rendered client-side HD video blob using local ffmpeg.wasm (`-c:v copy -c:a aac`).
 * Keeps full HD video quality with zero re-encoding of video frames.
 */
export async function muxAudioIntoVideo(
  videoBlob: Blob,
  videoExt: string,
  audioUrl: string,
  onStatus?: (msg: string) => void
): Promise<{ blob: Blob; ext: string }> {
  onStatus?.("Fetching template audio track…");
  const audioRes = await fetch(audioUrl);
  if (!audioRes.ok) {
    throw new Error(`Audio fetch failed (${audioRes.status})`);
  }
  const audioBlob = await audioRes.blob();

  onStatus?.("Merging HD video and audio…");
  const ffmpeg = await getLoadedFFmpeg();
  const inVideoName = `in_video.${videoExt === "webm" ? "webm" : "mp4"}`;
  const inAudioName = "in_audio.m4a";
  const outName = "out_with_audio.mp4";

  await ffmpeg.writeFile(inVideoName, await fetchFile(videoBlob));
  await ffmpeg.writeFile(inAudioName, await fetchFile(audioBlob));

  const args =
    videoExt === "webm"
      ? [
          "-y",
          "-i",
          inVideoName,
          "-i",
          inAudioName,
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-pix_fmt",
          "yuv420p",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-map",
          "0:v:0",
          "-map",
          "1:a:0",
          "-shortest",
          "-movflags",
          "+faststart",
          outName,
        ]
      : [
          "-y",
          "-i",
          inVideoName,
          "-i",
          inAudioName,
          "-c:v",
          "copy",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-map",
          "0:v:0",
          "-map",
          "1:a:0",
          "-shortest",
          "-movflags",
          "+faststart",
          outName,
        ];

  const exitCode = await ffmpeg.exec(args);
  if (exitCode !== 0) {
    throw new Error(`Audio merge exited with code ${exitCode}`);
  }

  const outData = await ffmpeg.readFile(outName);
  const outBytes =
    outData instanceof Uint8Array ? outData : new TextEncoder().encode(String(outData));
  const outBuffer = new Uint8Array(outBytes);

  // Clean up in-memory files
  await Promise.allSettled([
    ffmpeg.deleteFile(inVideoName),
    ffmpeg.deleteFile(inAudioName),
    ffmpeg.deleteFile(outName),
  ]);

  return {
    blob: new Blob([outBuffer], { type: "video/mp4" }),
    ext: "mp4",
  };
}
