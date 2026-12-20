"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart } from "lucide-react";
import Brand from "./Brand";

export default function Footer() {
  const path = usePathname();
  if (path.startsWith("/editor") || path.startsWith("/admin")) return null;
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-nav">
          <Brand />
          <nav aria-label="Footer">
            <Link href="/templates">All templates</Link>
            <Link href="/templates?type=video">Video invitations</Link>
            <Link href="/editor">Card editor</Link>
            {path === "/" ? <a href="#how-it-works">How it works</a> : <Link href="/#how-it-works">How it works</Link>}
            <Link href="/about">About us</Link>
          </nav>
        </div>
        <div className="footer-note">
          <span>© {new Date().getFullYear()} GetMyInvites</span>
          <span>Made with <Heart size={13} fill="currentColor" /> in India</span>
        </div>
      </div>
    </footer>
  );
}
