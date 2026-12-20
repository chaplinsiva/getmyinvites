"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CirclePlay, Download, WandSparkles } from "lucide-react";
import { useState } from "react";
import { localVideo, type Invitation } from "@/lib/invitations";
import { useCatalog } from "@/components/studio/Catalog";
import InvitationPreview from "@/components/studio/InvitationPreview";

const petals = [
  [4, 23, 11, 8], [35, 38, 16, 4], [45, 13, 10, 9], [52, 40, 12, 3],
  [57, 64, 9, 6], [69, 8, 13, 2], [86, 36, 10, 5], [96, 24, 13, 1],
  [41, 53, 14, 7], [8, 2, 9, 3], [55, 17, 13, 5], [83, 52, 11, 9],
];

export default function Hero() {
  const [preview, setPreview] = useState<Invitation>();
  const { videos } = useCatalog();
  const film = videos.find(d => d.preview && !d.landscape && d.occasion === "wedding") || localVideo;
  return (
    <section className="hero">
      <div className="hero-art">
        <Image src="/studio/lake-palace.webp" alt="A bride and groom beside an Udaipur lake at sunset" fill unoptimized preload />
      </div>
      <div className="petals" aria-hidden="true">
        {petals.map(([x,y,width,delay]) =>
          <i key={x} style={{ left: x + "%", top: y + "%", width, animationDelay: -delay + "s", animationDuration: 10 + delay + "s" }} />
        )}
      </div>
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <div className="kicker">Online Invitation Maker</div>
          <h1>Wedding Invitations<br/>
            <span>Made with Love
              <svg viewBox="0 0 66 58" fill="none" aria-hidden="true">
                <path d="M22 49C16 40 3 18 10 10Q20-1 28 24C42-1 66 2 57 20C51 32 30 39 20 53" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </span>
          </h1>
          <p>Design beautiful digital cards and animated video invitations for your wedding and every celebration along the way.</p>
          <div className="hero-actions">
            <Link className="button" href="/templates">Browse Templates <ArrowRight size={19} /></Link>
            <button className="watch" onClick={() => setPreview(film)}><CirclePlay size={26} /> Watch Preview</button>
          </div>
          <ul className="features">
            <li><WandSparkles/>Free to edit</li>
            <li><BadgeCheck/>No sign-up</li>
            <li><Download/>HD downloads</li>
          </ul>
        </div>
      </div>
      {preview && <InvitationPreview design={preview} close={() => setPreview(undefined)} />}
    </section>
  );
}
