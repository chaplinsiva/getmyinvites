import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource/allura";
import "@fontsource/great-vibes";
import "@fontsource/rozha-one";
import "@fontsource/alex-brush";
import "@fontsource-variable/cinzel";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/playfair-display";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Analytics } from "@vercel/analytics/next";

const title = "GetMyInvites | Wedding Invitation Maker";
const description = "Create personal Indian wedding invitations, save the dates and animated videos. Choose a design, edit your details and preview for free.";

export const metadata: Metadata = {
  metadataBase: new URL("https://getmyinvites.com"),
  title, description,
  openGraph: {
    title, description, siteName: "GetMyInvites", type: "website",
    images: [{ url: "/studio/lake-palace.webp", width: 1536, height: 1024, alt: "A lakeside Indian wedding" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/studio/lake-palace.webp"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className="antialiased">
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
