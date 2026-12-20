import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Download, LayoutGrid, PenLine } from "lucide-react";
import Hero from "@/components/home/Hero";
import { Flourish } from "@/components/layout/Brand";
import Gallery from "@/components/studio/Gallery";
import { CatalogProvider } from "@/components/studio/Catalog";
import { occasions } from "@/lib/invitations";

export const metadata: Metadata = {
  title: "GetMyInvites | Animated Indian Wedding Video Invitation Maker",
  description:
    "Create and download animated Indian wedding video invitations online in 9:16 Reels / WhatsApp Status and 16:9 HD formats. Edit couple names, dates & photos live — no login required.",
  alternates: {
    canonical: "https://getmyinvites.com",
  },
};

const homeFaqs = [
  {
    q: "How do I make an animated wedding video invitation online?",
    a: "Choose any 9:16 vertical or 16:9 widescreen template on GetMyInvites, enter your couple names, date, time, and venue, preview live in your browser, and export a crisp HD MP4.",
  },
  {
    q: "Do I need to install an app or sign up?",
    a: "No app download or account registration is required. Everything works directly in your mobile or desktop browser.",
  },
  {
    q: "Are the videos ready for WhatsApp Status and Instagram Reels?",
    a: "Yes. Our 9:16 vertical invitations are optimized for WhatsApp Status and Instagram Reels, and 16:9 landscape templates work great for YouTube and large screens.",
  },
];

const steps = [
  { Icon: LayoutGrid, title: "Choose a design", body: "Browse by occasion and save the cards and videos you love." },
  { Icon: PenLine, title: "Make it yours", body: "Add your names, dates and venue. See every change in the live preview." },
  { Icon: Download, title: "Download and share", body: "Download your finished invitation and send it to your guests on WhatsApp or by email." },
];

export default function Home() {
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "GetMyInvites",
    url: "https://getmyinvites.com",
    logo: "https://getmyinvites.com/logos/LogoWithNameandTagline.png",
  };
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "GetMyInvites",
    url: "https://getmyinvites.com",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://getmyinvites.com/templates?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeFaqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <CatalogProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Hero />
      <section className="wrap occasions">
        <h2 className="section-title"><Flourish/>Explore by Occasion<Flourish/></h2>
        <div className="occasion-grid">
          {occasions.map(({id, name}) => (
            <Link key={id} href={"/templates?occasion=" + id}>
              <div><Image width={585} height={437} alt="" src={"/studio/" + id + ".webp"} unoptimized/></div>
              {name}
            </Link>
          ))}
        </div>
      </section>
      <section className="wrap featured">
        <div className="section-top">
          <h2>Featured Invitations</h2>
          <Link className="text-link" href="/templates">View all <ArrowRight size={18}/></Link>
        </div>
        <Gallery featured />
      </section>
      <section id="how-it-works" className="steps">
        <div className="wrap">
          <h2 className="section-title"><Flourish/>How it works<Flourish/></h2>
          <ol>{steps.map(({ Icon, title, body }) => (
            <li key={title}><Icon size={29} /><h3>{title}</h3><p>{body}</p></li>
          ))}</ol>
          <Link href="/editor" className="button">Create your invitation <ArrowRight size={18}/></Link>
        </div>
      </section>
      <section className="wrap" style={{ paddingTop: "3rem", paddingBottom: "4rem" }}>
        <h2 className="section-title"><Flourish/>Frequently Asked Questions<Flourish/></h2>
        <div style={{ maxWidth: "48rem", margin: "1.5rem auto 0", display: "grid", gap: "0.75rem" }}>
          {homeFaqs.map((item) => (
            <details key={item.q} style={{ background: "#fff", border: "1px solid rgba(212,175,112,0.35)", borderRadius: "1rem", padding: "1rem 1.25rem" }}>
              <summary style={{ fontWeight: 600, cursor: "pointer" }}>{item.q}</summary>
              <p style={{ marginTop: "0.5rem", fontSize: "0.9rem", opacity: 0.8, lineHeight: 1.5 }}>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </CatalogProvider>
  );
}
