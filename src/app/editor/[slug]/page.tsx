import type { Metadata } from "next";
import { createClient } from "@/utils/supabase/server";
import EasyVideoEditorClient from "@/components/frameflow/EasyVideoEditorClient";

const BASE_URL = "https://getmyinvites.com";

async function getTemplateSeo(slug: string) {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("templates")
      .select("slug, name, description, thumbnail_url, preview_url, price, aspect_ratio, duration, updated_at, created_at")
      .eq("slug", slug)
      .maybeSingle();
    return data;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tpl = await getTemplateSeo(slug);

  const name = tpl?.name || slug.replace(/-/g, " ");
  const price = Number(tpl?.price) > 0 ? Number(tpl?.price) : 99;
  const description =
    tpl?.description ||
    `Customize ${name} online on GetMyInvites. Edit couple names, wedding dates & photos in seconds and export a crisp HD video invitation for just ₹${price}.`;
  const canonicalUrl = `${BASE_URL}/editor/${encodeURIComponent(slug)}`;
  const ogImage = tpl?.thumbnail_url || `${BASE_URL}/logos/LogoWithNameandTagline.png`;

  return {
    title: `${name} — Online Video Invitation Maker | GetMyInvites`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    keywords: [
      name,
      "wedding video invitation",
      "online wedding invite",
      "indian wedding invitation video",
      "whatsapp wedding invite",
      "save the date video",
      tpl?.aspect_ratio === "16:9" ? "landscape wedding invitation" : "instagram reels wedding invite",
      "getmyinvites",
    ],
    openGraph: {
      title: `${name} | GetMyInvites`,
      description,
      url: canonicalUrl,
      siteName: "GetMyInvites",
      type: "website",
      images: [
        {
          url: ogImage,
          alt: `${name} wedding invitation template`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} | GetMyInvites`,
      description,
      images: [ogImage],
    },
  };
}

export default async function EditorSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tpl = await getTemplateSeo(slug);
  const price = Number(tpl?.price) > 0 ? Number(tpl?.price) : 99;
  const canonicalUrl = `${BASE_URL}/editor/${encodeURIComponent(slug)}`;

  const productJsonLd = tpl
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: tpl.name,
        description:
          tpl.description ||
          `Customizable animated wedding invitation video template (${tpl.aspect_ratio || "9:16"}).`,
        image: tpl.thumbnail_url ? [tpl.thumbnail_url] : undefined,
        brand: {
          "@type": "Brand",
          name: "GetMyInvites",
        },
        offers: {
          "@type": "Offer",
          url: canonicalUrl,
          priceCurrency: "INR",
          price: price,
          availability: "https://schema.org/InStock",
        },
      }
    : null;

  const videoJsonLd =
    tpl && tpl.preview_url
      ? {
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: `${tpl.name} — Wedding Video Invitation`,
          description:
            tpl.description ||
            `Preview and customize ${tpl.name} animated wedding invitation video on GetMyInvites.`,
          thumbnailUrl: tpl.thumbnail_url ? [tpl.thumbnail_url] : undefined,
          contentUrl: tpl.preview_url,
          uploadDate: tpl.created_at || new Date().toISOString(),
        }
      : null;

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
        />
      )}
      {videoJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
        />
      )}
      <EasyVideoEditorClient slug={slug} />
    </>
  );
}
