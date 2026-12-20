"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Heart, Menu, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Brand from "./Brand";
import { occasions } from "@/lib/invitations";

export default function Header() {
  const [menu, setMenu] = useState<"mobile" | "templates" | null>(null);
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menu) return;
    const closeOutside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setMenu(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  if (pathname.startsWith("/editor") || pathname.startsWith("/admin")) return null;

  const links = (
    <>
      <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Home</Link>
      <div className="template-links">
        <Link href="/templates" aria-current={pathname === "/templates" ? "page" : undefined}>Templates</Link>
        <button aria-label="Browse template categories" aria-expanded={menu === "templates"}
          onClick={() => setMenu(menu === "templates" ? null : "templates")}>
          <ChevronDown size={15} />
        </button>
        {menu === "templates" && (
          <div className="nav-popover">
            <Link href="/templates">All templates</Link>
            <Link href="/templates?type=video">Video invitations</Link>
            <Link href="/templates?type=card">Digital cards</Link>
            <hr />
            {occasions.map(o => <Link key={o.id} href={"/templates?occasion=" + o.id}>{o.name}</Link>)}
          </div>
        )}
      </div>
      {pathname === "/" ? <a href="#how-it-works">How it works</a> : <Link href="/#how-it-works">How it works</Link>}
      <Link href="/about" aria-current={pathname === "/about" ? "page" : undefined}>About us</Link>
    </>
  );

  return (
    <header className="site-header" ref={header} onClick={e => {
      if ((e.target as Element).closest("a")) setMenu(null);
    }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null); }}>
      <div className="wrap header-inner">
        <Brand />
        <nav aria-label="Main" className="main-nav">{links}</nav>
        <div className="header-actions">
          <Link className="saved-link" href="/templates?saved=1" aria-label="Saved invitations"><Heart size={21} /><span>Saved</span></Link>
          <Link className="button create-link" href="/editor"><Sparkles size={17} />Create Invite</Link>
          <button className="menu-button" aria-label="Navigation menu" aria-expanded={menu === "mobile"}
            onClick={() => setMenu(menu === "mobile" ? null : "mobile")}>{menu === "mobile" ? <X /> : <Menu />}</button>
        </div>
        {menu === "mobile" && <nav className="mobile-nav" aria-label="Mobile">{links}
          <Link href="/templates?type=video">Video invitations</Link>
          <Link href="/templates?saved=1">Saved invitations</Link>
        </nav>}
      </div>
    </header>
  );
}
