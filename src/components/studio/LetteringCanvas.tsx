"use client";

import { useEffect, useRef, type RefObject } from "react";
import { canvasHeight, canvasWidth, loadFonts, paintText, type Bounds, type Lettering } from "./lettering";

export default function LetteringCanvas({ layers, selected, boxes, small }: {
  layers: Lettering[];
  selected?: string;
  boxes?: RefObject<Bounds[]>;
  small?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    loadFonts(layers).then(() => {
      const ctx = canvas.current?.getContext("2d");
      if (cancelled || !ctx) return;
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      const bounds = paintText(ctx, layers, selected);
      if (boxes) boxes.current = bounds;
    });
    return () => { cancelled = true; };
  }, [layers, selected, boxes]);
  return (
    <canvas ref={canvas} className="lettering" width={canvasWidth / (small ? 2 : 1)}
      height={canvasHeight / (small ? 2 : 1)} aria-label={layers.map(l => l.text).join(" ")} />
  );
}
