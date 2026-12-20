"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { FrameflowSchema } from "@/lib/frameflow";

export interface FrameflowSandboxHandle {
  applyPatch: (patch: {
    key: string;
    value?: string | number | boolean;
    fileDataUrl?: string;
    fileName?: string;
    fileType?: string;
  }) => void;
  clickScene: (selector: string, index: number) => void;
  togglePlay: () => void;
  seekTime: (timeSec: number) => void;
  requestSchema: () => void;
  renderPreview480p: (onProgress?: (pct: number) => void) => Promise<Blob>;
  renderPaidHD: (
    renderToken: string,
    onProgress?: (pct: number) => void
  ) => Promise<{ blob: Blob; ext: string }>;
}

interface FrameflowSandboxProps {
  slug: string;
  html: string;
  isUnlocked: boolean;
  onReady?: () => void;
  onSchema?: (schema: FrameflowSchema) => void;
  onTime?: (currentTime: number, duration: number) => void;
  onRequestHd?: () => void;
}

export const FrameflowSandbox = forwardRef<
  FrameflowSandboxHandle,
  FrameflowSandboxProps
>(function FrameflowSandbox(
  { slug, html, isUnlocked, onReady, onSchema, onTime, onRequestHd },
  ref
) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);

  const pending480Ref = useRef<
    Map<
      string,
      {
        resolve: (blob: Blob) => void;
        reject: (err: Error) => void;
        onProgress?: (pct: number) => void;
      }
    >
  >(new Map());

  const pendingHdRef = useRef<
    Map<
      string,
      {
        resolve: (res: { blob: Blob; ext: string }) => void;
        reject: (err: Error) => void;
        onProgress?: (pct: number) => void;
      }
    >
  >(new Map());

  useEffect(() => {
    const handleMessage = (ev: MessageEvent) => {
      if (ev.source !== iframeRef.current?.contentWindow) return;
      const msg = ev.data;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "celite:ready") {
        setReady(true);
        onReady?.();
        iframeRef.current?.contentWindow?.postMessage(
          { type: "celite:request_schema" },
          "*"
        );
      } else if (msg.type === "celite:schema" && msg.schema) {
        onSchema?.(msg.schema as FrameflowSchema);
      } else if (msg.type === "celite:time") {
        onTime?.(Number(msg.currentTime || 0), Number(msg.duration || 10));
      } else if (msg.type === "celite:request_render_hd") {
        onRequestHd?.();
      } else if (msg.type === "celite:render_480p_progress") {
        const entry = pending480Ref.current.get(msg.requestId);
        entry?.onProgress?.(Number(msg.progress || 0));
      } else if (msg.type === "celite:render_480p_done") {
        const entry = pending480Ref.current.get(msg.requestId);
        if (entry) {
          pending480Ref.current.delete(msg.requestId);
          entry.resolve(new Blob([msg.buffer], { type: "video/mp4" }));
        }
      } else if (msg.type === "celite:render_480p_error") {
        const entry = pending480Ref.current.get(msg.requestId);
        if (entry) {
          pending480Ref.current.delete(msg.requestId);
          entry.reject(new Error(String(msg.error || "Preview render failed")));
        }
      } else if (msg.type === "mmi:render_hd_progress") {
        const entry = pendingHdRef.current.get(msg.requestId);
        entry?.onProgress?.(Number(msg.progress || 0));
      } else if (msg.type === "mmi:render_hd_done") {
        const entry = pendingHdRef.current.get(msg.requestId);
        if (entry) {
          pendingHdRef.current.delete(msg.requestId);
          const mimeType = String(msg.mimeType || "video/mp4");
          const ext = String(msg.ext || "mp4");
          entry.resolve({
            blob: new Blob([msg.buffer], { type: mimeType }),
            ext,
          });
        }
      } else if (msg.type === "mmi:render_hd_error") {
        const entry = pendingHdRef.current.get(msg.requestId);
        if (entry) {
          pendingHdRef.current.delete(msg.requestId);
          entry.reject(new Error(String(msg.error || "HD render failed")));
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onReady, onSchema, onTime, onRequestHd]);

  useImperativeHandle(ref, () => ({
    applyPatch(patch) {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "celite:apply_patch", ...patch },
        "*"
      );
    },
    clickScene(selector, index) {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "celite:click_scene", selector, index },
        "*"
      );
    },
    togglePlay() {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "celite:play_toggle" },
        "*"
      );
    },
    seekTime(timeSec) {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "celite:seek_time", timeSec },
        "*"
      );
    },
    requestSchema() {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "celite:request_schema" },
        "*"
      );
    },
    renderPreview480p(onProgress) {
      return new Promise<Blob>((resolve, reject) => {
        const win = iframeRef.current?.contentWindow;
        if (!win) {
          reject(new Error("Editor canvas is not ready yet."));
          return;
        }
        const requestId = `p480_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        pending480Ref.current.set(requestId, { resolve, reject, onProgress });
        win.postMessage({ type: "celite:render_480p", requestId }, "*");
      });
    },
    renderPaidHD(renderToken, onProgress) {
      return new Promise<{ blob: Blob; ext: string }>((resolve, reject) => {
        const win = iframeRef.current?.contentWindow;
        if (!win) {
          reject(new Error("Editor canvas is not ready yet."));
          return;
        }
        const requestId = `hd_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        pendingHdRef.current.set(requestId, { resolve, reject, onProgress });
        win.postMessage(
          { type: "mmi:render_hd", requestId, renderToken },
          "*"
        );
      });
    },
  }));

  return (
    <div className="relative w-full h-full bg-[#09070a] overflow-hidden">
      <iframe
        ref={iframeRef}
        title={`Video invitation preview for ${slug}`}
        srcDoc={html}
        sandbox="allow-scripts"
        className="w-full h-full border-0 block bg-[#09070a]"
      />

      {!ready && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09070a]/95 text-[#FFF9F2] gap-3 pointer-events-none">
          <div className="w-8 h-8 border-2 border-[#D4AF70] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs tracking-wider uppercase text-[#D4AF70]">
            Preparing your invitation…
          </p>
        </div>
      )}

      {ready && !isUnlocked && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none">
          <div className="px-2 py-1 rounded-md bg-black/20 border border-white/15 rotate-[-18deg]">
            <span className="text-white/75 font-semibold tracking-wider text-[10px] sm:text-sm">
              getmyinvites.com
            </span>
          </div>
        </div>
      )}
    </div>
  );
});
