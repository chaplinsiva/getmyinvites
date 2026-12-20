import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import "./about.css";

export const metadata: Metadata = { title: "About GetMyInvites | Wedding Invitations" };

const questions = [
  ["Can I try a design before paying?", "Yes. Edit and preview any design for free, without an account. You can also download a watermarked PNG from the card editor."],
  ["What does a finished invitation cost?", "A watermark-free digital card costs ₹49. Video prices are shown on each design and again before checkout. Each purchase is a one-time payment."],
  ["What can I personalize?", "On a card, change the wording, typefaces and colors, or drag the text into place. Video designs offer their own editable fields, including photos where supported."],
  ["How do I send my invitation?", "Download your finished card or video. Attach it to a WhatsApp message or email, or post it to your story."],
];

export default function About() {
  return (
    <div className="about wrap">
      <section>
        <div>
          <div className="kicker">Our story</div>
          <h1>It starts with <span>an invitation</span></h1>
          <p>A yellow splash of haldi. A night of dancing. A wedding by the lake. Each celebration has a feeling of its own, and the invitation is your guests’ first glimpse of it.</p>
          <p>We built GetMyInvites to help couples create their own Indian wedding cards and videos. Choose the artwork that feels like you and add the details in your own words.</p>
          <Link href="/templates" className="button">Explore templates <ArrowRight size={18}/></Link>
        </div>
        <Image src="/studio/save-the-date.webp" alt="A couple looking across the lake at a palace" width={585} height={437} unoptimized loading="eager" />
      </section>
      <section className="questions">
        <h2>Common questions</h2>
        {questions.map(([q,a]) => <details key={q}><summary>{q}<Plus size={19}/></summary><p>{a}</p></details>)}
      </section>
    </div>
  );
}
