import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Wedding Invitation Templates | GetMyInvites",
  description: "Browse wedding cards, animated invitations and save the dates. Personalize each design in your browser and download a digital card or an HD video.",
  alternates: { canonical: "https://getmyinvites.com/templates" },
};

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
