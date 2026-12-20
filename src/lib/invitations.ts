import type { FrameflowTemplateSummary } from "./frameflow";

export const occasions = [
  { id: "wedding", name: "Wedding" },
  { id: "save-the-date", name: "Save the Date" },
  { id: "engagement", name: "Engagement" },
  { id: "haldi", name: "Haldi" },
  { id: "mehendi", name: "Mehendi" },
  { id: "sangeet", name: "Sangeet" },
] as const;

type Occasion = typeof occasions[number]["id"];
export type Invitation = {
  slug: string;
  name: string;
  occasion: Occasion;
  type: "card" | "video";
  art: string;
  price: number;
  landscape?: boolean;
  duration?: string | null;
  preview?: string | null;
  description?: string | null;
  remote?: boolean;
};

export type Stationery = Invitation & { ink: string; accent: string; start: number; end: number };

function card(slug: string, name: string, occasion: Occasion, ink: string, accent: string, start = 22, end = 58): Stationery {
  return { slug, name, occasion, type: "card", price: 49, art: "/studio/" + slug + ".webp", ink, accent, start, end };
}

export const stationery: Stationery[] = [
  card("rose", "Rose Garden", "wedding", "#693441", "#a1294c", 21, 53),
  card("garnet", "Royal Jaipur", "wedding", "#fff1cd", "#ffdc91", 25, 57),
  card("wisteria", "Lakeside Vows", "save-the-date", "#253359", "#373376", 24, 59),
  card("marigold", "Marigold Morning", "haldi", "#6c3512", "#a94305", 23, 59),
  card("jasmine", "Jasmine & Henna", "mehendi", "#173f38", "#105644", 21, 53),
  card("starlight", "Under the Stars", "sangeet", "#fff4e6", "#ffdda8", 21, 52),
  card("lotus", "Temple Lotus", "wedding", "#633530", "#9c2842", 23, 56),
  card("magnolia", "Magnolia Bloom", "engagement", "#464d39", "#934538", 29, 64),
  { ...card("pheras", "Garden Pheras", "wedding", "#69331c", "#912b23", 21, 54), art: "/poster-template.jpg" },
];

export const localVideo: Stationery = {
  ...stationery[8], slug: "garden-film", name: "Garden Pheras Film", type: "video",
  preview: "/wedding-animation.mp4", price: 99, duration: "10s",
};

export function fromCatalog(item: FrameflowTemplateSummary): Invitation {
  const title = (item.name + " " + item.slug).toLowerCase();
  const occasion = occasions.slice(1).find(({id}) =>
    id === "mehendi" ? /meh[ae]?ndi/.test(title) : title.replace(/ /g, "-").includes(id)
  )?.id ?? "wedding";
  return {
    remote: true, type: "video", slug: item.slug, name: item.name, occasion,
    price: Number(item.price) > 0 ? Number(item.price) : 99,
    art: item.thumbnail_url || "", description: item.description, preview: item.preview_url,
    duration: item.duration, landscape: item.aspect_ratio === "16:9",
  };
}

export function editorUrl(design: Invitation) {
  if (design.remote) return "/editor/" + encodeURIComponent(design.slug);
  return design.type === "video" ? "/editor?mode=video" : "/editor?design=" + design.slug;
}

export const designId = (design: Invitation) => (design.remote ? "catalog/" : "studio/") + design.slug;
