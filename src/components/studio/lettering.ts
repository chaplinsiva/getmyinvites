import { occasions, type Stationery } from "@/lib/invitations";

export const typefaces = {
  "Great Vibes": "Great Vibes", Allura: "Allura", "Alex Brush": "Alex Brush",
  Cormorant: "Cormorant Garamond Variable", Playfair: "Playfair Display Variable",
  Cinzel: "Cinzel Variable", "Rozha One": "Rozha One", Montserrat: "Montserrat Variable",
};

export type Lettering = {
  id: string;
  label: string;
  text: string;
  x: number;
  y: number;
  font: keyof typeof typefaces;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  shadow: boolean;
  align: "left" | "center" | "right";
  transform: "none" | "uppercase" | "lowercase";
  spacing: number;
};

// Sample typography follows the space and palette of each illustration.
const treatments: Record<string, [string, string, Lettering["font"], number]> = {
  rose: ["Aarav", "Diya", "Great Vibes", 64],
  garnet: ["Arjun", "Meera", "Cinzel", 47],
  wisteria: ["Kabir", "Siya", "Allura", 76],
  marigold: ["Ishaan", "Riya", "Alex Brush", 70],
  jasmine: ["Aditya", "Anika", "Playfair", 48],
  starlight: ["Rohan", "Priya", "Great Vibes", 64],
  lotus: ["Vikram", "Kavya", "Cormorant", 60],
  magnolia: ["Karan", "Aisha", "Allura", 76],
};

export function makeLayers(design: Stationery): Lettering[] {
  const { ink, accent, start, end, occasion } = design;
  const [first, second, face, size] = treatments[design.slug] || treatments.rose;
  const title = occasions.find(o => o.id === occasion)?.name ?? "Wedding";
  const heading = occasion === "wedding" ? "Together with their families" :
    occasion === "save-the-date" ? title : title + " celebration";
  const message = occasion === "wedding" ? "Invite you to their wedding" :
    occasion === "save-the-date" ? "Are getting married" : "Join us to celebrate";

  function line(id: string, label: string, text: string, at: number, font: Lettering["font"], size: number, color = ink, spacing = 0): Lettering {
    return {
      id, label, text, x: 50, y: start + (end - start) * at, font, size, color, spacing,
      align: "center", bold: false, italic: false, shadow: false, transform: "none",
    };
  }

  return [
    line("intro", "Opening line", heading.toUpperCase(), 0, "Montserrat", 14, ink, 1.5),
    line("first", "First name", first, .19, face, size, accent),
    line("and", "Connector", "&", .32, "Cormorant", 31, accent),
    line("second", "Second name", second, .51, face, size, accent),
    line("message", "Invitation message", message.toUpperCase(), .7, "Montserrat", 14, ink, 1.4),
    line("date", "Date and time", "12 December 2027 · 7:00 PM", .85, "Cinzel", 20, accent, .5),
    line("venue", "Venue", "Lake Palace, Udaipur", 1, "Playfair", 20),
  ];
}

export const canvasWidth = 1144;
export const canvasHeight = 2048;

function font(layer: Lettering) {
  return (layer.italic ? "italic " : "") + (layer.bold ? "700 " : "400 ") +
    layer.size * 2 + 'px "' + typefaces[layer.font] + '", serif';
}

export async function loadFonts(layers: Lettering[]) {
  await Promise.all(layers.map(l => document.fonts.load(font(l), l.text).catch(() => [])));
}

export type Bounds = { id: string; x: number; y: number; width: number; height: number };

export function paintText(ctx: CanvasRenderingContext2D, layers: Lettering[], selected?: string): Bounds[] {
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.scale(width / canvasWidth, height / canvasHeight);
  const boxes = layers.map(layer => {
    ctx.save();
    const x = layer.x * canvasWidth / 100;
    const y = layer.y * canvasHeight / 100;
    const text = layer.transform === "lowercase" ? layer.text.toLowerCase() :
      layer.transform === "uppercase" ? layer.text.toUpperCase() : layer.text;
    ctx.font = font(layer);
    ctx.letterSpacing = layer.spacing * 2 + "px";
    ctx.fillStyle = layer.color;
    ctx.textAlign = layer.align;
    ctx.textBaseline = "middle";
    if (layer.shadow) {
      ctx.shadowColor = "rgba(40, 14, 10, .32)";
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 3;
    }
    const lines = text.split("\n");
    const lineHeight = layer.size * 2.35;
    const maxWidth = canvasWidth * .84;
    const w = Math.max(40, ...lines.map(line => Math.min(ctx.measureText(line).width, maxWidth)));
    const h = lineHeight * lines.length;
    const left = layer.align === "center" ? x - w/2 : layer.align === "right" ? x - w : x;
    lines.forEach((line,i) => ctx.fillText(line, x, y + (i - (lines.length - 1)/2) * lineHeight, maxWidth));
    ctx.restore();
    if (selected === layer.id) {
      ctx.strokeStyle = "#b63864";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 6]);
      ctx.strokeRect(left - 14, y - h/2 - 6, w + 28, h + 12);
    }
    return { id: layer.id, x: left, y: y - h/2, width: w, height: h };
  });
  ctx.restore();
  return boxes;
}
