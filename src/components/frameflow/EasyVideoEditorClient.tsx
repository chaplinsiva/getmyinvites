"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clapperboard, Download, ImagePlus, LayoutGrid, LoaderCircle, Maximize, Minimize, Palette, Pause, PenLine, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import StudioBar from "@/components/studio/StudioBar";
import {
  FrameflowSandbox,
  type FrameflowSandboxHandle,
} from "@/components/frameflow/FrameflowSandbox";
import { EasyEditorInspector, type ControlPatch } from "@/components/frameflow/EasyEditorInspector";
import type { FrameflowManifest, FrameflowSchema, FrameflowControlSchema } from "@/lib/frameflow";
import { initiateRazorpayPayment } from "@/utils/razorpayClient";
import { createClient } from "@/utils/supabase/client";
import { muxAudioIntoVideo } from "@/lib/muxAudioClient";

const ADMIN_USER_ID = "9bb9ad84-710f-419e-a84c-f3b8ef78931b";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, "0");
  return `${mins}:${rem}`;
}

export default function EasyVideoEditorClient({ slug }: { slug: string }) {
  const sandboxRef = useRef<FrameflowSandboxHandle | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [active, setActive] = useState("Details");
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);
  const [edits, setEdits] = useState<Record<string, FrameflowControlSchema["value"]>>({});
  const panel = useRef<HTMLElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [manifest, setManifest] = useState<FrameflowManifest | null>(null);
  const [templateHtml, setTemplateHtml] = useState<string>("");
  const [schema, setSchema] = useState<FrameflowSchema | null>(null);
  const [priceInr, setPriceInr] = useState<number>(99);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(10);

  const [renderToken, setRenderToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [exportState, setExportState] = useState<"idle" | "paying" | "hd">("idle");
  const [exportProgress, setExportProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setIsAdmin(data.user?.id === ADMIN_USER_ID);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadBundle() {
      setLoading(true);
      setError(null);
      try {
        const [manifestRes, htmlRes, listRes] = await Promise.all([
          fetch(`/api/frameflow/${encodeURIComponent(slug)}/manifest`),
          fetch(`/api/frameflow/${encodeURIComponent(slug)}/html`),
          fetch(`/api/frameflow/templates`),
        ]);

        if (!htmlRes.ok) {
          throw new Error(
            "This invitation template could not be loaded. Please try again."
          );
        }

        const htmlText = await htmlRes.text();
        let manifestObj: FrameflowManifest = {};
        if (manifestRes.ok) {
          const mJson = await manifestRes.json();
          manifestObj = mJson.manifest || {};
        }

        if (listRes.ok) {
          const lJson = await listRes.json();
          const matched = (lJson.templates || []).find(
            (t: { slug: string; price?: number }) => t.slug === slug
          );
          if (matched && Number(matched.price) > 0) {
            setPriceInr(Number(matched.price));
          }
        }

        if (cancelled) return;
        setManifest(manifestObj);
        setTemplateHtml(htmlText);
        if (manifestObj.composition?.duration) {
          setDuration(Number(manifestObj.composition.duration));
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load template."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadBundle();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleSchema = useCallback((nextSchema: FrameflowSchema) => {
    setSchema(nextSchema);
    if (nextSchema.duration > 0) setDuration(nextSchema.duration);
  }, []);

  const handleTime = useCallback((t: number, d: number) => {
    setCurrentTime(t);
    if (d > 0 && t >= d - .04) {
      setPlaying(false);
      audioRef.current?.pause();
    }
    if (d > 0) setDuration(d);
    const audio = audioRef.current;
    if (audio && playing && !audio.paused && Number.isFinite(t)) {
      if (Math.abs(audio.currentTime - t) > 0.45) {
        audio.currentTime = Math.max(0, Math.min(t, audio.duration || t));
      }
    }
  }, [playing]);

  const runClientSideHdExport = async (token: string) => {
    if (!sandboxRef.current) return;
    setExportState("hd");
    setExportProgress(0);
    setStatusMessage("Rendering watermark-free HD video in your browser…");
    try {
      const { blob, ext } = await sandboxRef.current.renderPaidHD(
        token,
        (pct) => {
          setExportProgress(pct);
        }
      );

      const audioUrl = manifest?.audio?.url
        ? `/api/frameflow/${encodeURIComponent(slug)}/audio`
        : null;

      if (audioUrl) {
        try {
          const muxed = await muxAudioIntoVideo(blob, ext, audioUrl, (msg) => {
            setStatusMessage(msg);
          });
          triggerDownload(muxed.blob, `${slug}-hd.${muxed.ext}`);
          setStatusMessage("HD video with sound exported and downloaded!");
        } catch (muxErr) {
          console.warn("Audio mux failed, downloading video-only fallback:", muxErr);
          triggerDownload(blob, `${slug}-hd.${ext}`);
          setStatusMessage("HD video downloaded (audio could not be merged in this browser).");
        }
      } else {
        triggerDownload(blob, `${slug}-hd.${ext}`);
        setStatusMessage("HD video exported and downloaded!");
      }
    } catch (err: unknown) {
      setStatusMessage(
        err instanceof Error ? err.message : "HD export failed."
      );
    } finally {
      setExportState("idle");
      setExportProgress(0);
    }
  };

  const handleAdminDownloadTest = async () => {
    if (!sandboxRef.current || exportState !== "idle" || !isAdmin) return;
    setStatusMessage("Verifying admin access…");
    try {
      const res = await fetch("/api/admin/render-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      const json = await res.json();
      if (!res.ok || !json.renderToken) {
        throw new Error(json.error || "Admin authorization failed.");
      }
      setRenderToken(json.renderToken);
      await runClientSideHdExport(json.renderToken);
    } catch (err: unknown) {
      setStatusMessage(
        err instanceof Error ? err.message : "Admin test export failed."
      );
      setExportState("idle");
    }
  };

  const handlePaidHdExport = async () => {
    if (exportState !== "idle") return;
    if (renderToken) {
      await runClientSideHdExport(renderToken);
      return;
    }

    setExportState("paying");
    setStatusMessage("Opening checkout…");
    await initiateRazorpayPayment({
      itemType: "video",
      itemTitle: manifest?.name || slug,
      templateSlug: slug,
      onSuccess: async ({ renderToken: verifiedToken }) => {
        if (!verifiedToken) {
          setStatusMessage("We couldn’t unlock this export. Please keep your payment receipt.");
          setExportState("idle");
          return;
        }
        const token = verifiedToken;
        setRenderToken(token);
        setStatusMessage("Payment verified! Starting HD export…");
        await runClientSideHdExport(token);
      },
      onError: (msg) => {
        setStatusMessage(msg);
        setExportState("idle");
      },
      onDismiss: () => {
        setStatusMessage(null);
        setExportState("idle");
      },
    });
  };

  const width = manifest?.composition?.width || 1920;
  const height = manifest?.composition?.height || 1080;
  const controls = schema?.controls ?? [];
  const groups = [
    { name:"Details", icon:PenLine, fields:controls.filter(c => c.kind === "text" || c.kind === "textarea") },
    { name:"Media", icon:ImagePlus, fields:controls.filter(c => c.kind === "file") },
    { name:"Style", icon:Palette, fields:controls.filter(c => !["text","textarea","file"].includes(c.kind)) },
    { name:"Scenes", icon:Clapperboard, fields:[] },
  ].filter(group => group.fields.length || (group.name === "Scenes" && schema?.scenes?.length));
  const current = groups.find(g => g.name === active) || groups[0];
  const busy = exportState !== "idle";

  function patch(change: ControlPatch) {
    const value = change.value;
    if (value !== undefined) setEdits(prev => ({...prev, [change.key]:value}));
    sandboxRef.current?.applyPatch(change);
  }

  function seek(t: number) {
    setCurrentTime(t);
    sandboxRef.current?.seekTime(t);
    setPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = Math.max(0, Math.min(t, audioRef.current.duration || t));
    }
  }

  useEffect(() => {
    if (!expanded) return;
    const exit = (event: KeyboardEvent) => { if (event.key === "Escape") setExpanded(false); };
    document.addEventListener("keydown", exit);
    return () => document.removeEventListener("keydown", exit);
  }, [expanded]);

  if (loading || error || !templateHtml) {
    return <div className="studio-message">
      <div>
        {loading ? <><LoaderCircle className="animate-spin" size={32}/><p role="status">Preparing your invitation…</p></> :
          <><h1>Invitation unavailable</h1><p>{error || "Choose a different invitation to continue."}</p></>}
        <Link href="/templates" className={loading ? "text-link" : "button"}>Back to templates</Link>
      </div>
    </div>;
  }

  const hasAudio = Boolean(manifest?.audio?.url);
  const audioSrc = hasAudio ? `/api/frameflow/${encodeURIComponent(slug)}/audio` : null;

  return (
    <div className={"studio video-studio" + (expanded ? " expanded" : "")}>
      {audioSrc && (
        <audio
          ref={audioRef}
          src={audioSrc}
          preload="auto"
          muted={muted}
          playsInline
        />
      )}
      <StudioBar name={manifest?.name || slug.replaceAll("-", " ")}>
        {isAdmin && <button disabled={busy || !ready} className="text-link" onClick={handleAdminDownloadTest}>Admin test</button>}
        <button className="button" disabled={busy || !ready} onClick={handlePaidHdExport}>
          {busy ? <LoaderCircle className="animate-spin" size={18}/> : <Download size={17}/>}
          {exportState === "hd" ? "Rendering " + exportProgress + "%" : exportState === "paying" ? "Opening checkout" :
            renderToken ? "Download HD" : "Export HD · ₹" + priceInr}
        </button>
      </StudioBar>
      <div className="workspace">
        <nav className="studio-tabs" aria-label="Editing tools">
          {groups.map(({name,icon:Icon}) => <button key={name} aria-pressed={name === current.name} onClick={() => {
            setActive(name);
            panel.current?.scrollTo(0,0);
          }}><Icon size={21}/>{name}</button>)}
          <Link href="/templates?type=video"><LayoutGrid size={21}/>Designs</Link>
        </nav>
        <aside className="inspector" aria-label="Personalize" ref={panel}>
          <div className="inspector-inner">
            <div className="inspector-title"><h2>{current?.name === "Details" ? "Invitation details" : current?.name || "Video editor"}</h2></div>
            <p>{current ? "Changes appear in your video preview." : "Preparing the editing tools…"}</p>
            <fieldset disabled={busy}>
              <EasyEditorInspector controls={(current?.fields || []).map(c => ({...c,value:edits[c.key] ?? c.value}))} onChange={patch}/>
              {current?.name === "Scenes" && schema?.scenes.map(scene => (
                <button key={scene.selector + scene.index} className="scene-choice" aria-pressed={scene.active}
                  onClick={() => { sandboxRef.current?.clickScene(scene.selector, scene.index); setPlaying(false); }}>
                  <Play size={15}/>{scene.label || "Scene " + (scene.index + 1)}
                </button>
              ))}
            </fieldset>
          </div>
        </aside>
        <section className="stage" aria-label="Live video preview">
          <div className="film-area">
            <div className="film" style={{ aspectRatio:width + "/" + height, width:"min(100cqw, " + (100*width/height) + "cqh)" }}>
              <FrameflowSandbox
                ref={sandboxRef}
                slug={slug}
                html={templateHtml}
                isUnlocked={Boolean(renderToken)}
                onSchema={handleSchema}
                onReady={() => {
                  setReady(true);
                  const start = Number(manifest?.previewTimestamp);
                  if (start > 0 && start < duration) seek(start);
                }}
                onTime={handleTime}
                onRequestHd={handlePaidHdExport}
              />
            </div>
          </div>
          <div className="player">
            <button className="icon-button" aria-label={playing ? "Pause" : "Play"} disabled={busy || !ready}
              onClick={() => {
                const startT = currentTime >= duration - .04 ? 0 : currentTime;
                if (currentTime >= duration - .04) seek(0);
                const nextPlaying = !playing;
                sandboxRef.current?.togglePlay();
                setPlaying(nextPlaying);
                const audio = audioRef.current;
                if (audio) {
                  if (nextPlaying) {
                    audio.currentTime = Math.max(0, Math.min(startT, audio.duration || startT));
                    audio.muted = muted;
                    audio.play().catch(() => {});
                  } else {
                    audio.pause();
                  }
                }
              }}>{playing ? <Pause size={16} fill="currentColor"/> : <Play size={16} fill="currentColor"/>}</button>
            <button className="icon-button" aria-label="Restart video" disabled={busy || !ready} onClick={() => seek(0)}><RotateCcw size={16}/></button>
            {hasAudio && (
              <button className="icon-button" aria-label={muted ? "Unmute sound" : "Mute sound"}
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  if (audioRef.current) audioRef.current.muted = next;
                }}>
                {muted ? <VolumeX size={16}/> : <Volume2 size={16}/>}
              </button>
            )}
            <input type="range" aria-label="Video timeline" min={0} max={Math.max(.1,duration)} step={.05} value={Math.min(duration,currentTime)}
              disabled={busy || !ready} onChange={e => seek(Number(e.target.value))}/>
            <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
            <button className="icon-button" aria-label={expanded ? "Exit preview" : "Enlarge preview"} onClick={() => setExpanded(!expanded)}>
              {expanded ? <Minimize size={17}/> : <Maximize size={17}/>}
            </button>
          </div>
        </section>
      </div>
      {statusMessage && <div role="status" className="studio-notice">
        {statusMessage}
        {!busy && <button aria-label="Dismiss" onClick={() => setStatusMessage(null)}><X size={16}/></button>}
      </div>}
    </div>
  );
}
