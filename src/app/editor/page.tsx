import type { Metadata } from "next";
import CardEditor from "@/components/studio/CardEditor";
import { localVideo, stationery } from "@/lib/invitations";

export const metadata: Metadata = {
  title: "Invitation Editor | GetMyInvites",
  description: "Design your own wedding invitation with custom text, colors and typography.",
};

export default async function EditorPage({ searchParams }: PageProps<"/editor">) {
  const params = await searchParams;
  const initial = params.mode === "video" ? localVideo :
    stationery.find(d => d.slug === params.design) ?? stationery[0];
  return <CardEditor key={initial.slug} initial={initial} />;
}
