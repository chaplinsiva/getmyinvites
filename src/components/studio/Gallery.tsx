"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown, Eye, Heart, LayoutGrid, Mail, Play, Search, Video } from "lucide-react";
import { designId, editorUrl, localVideo, occasions, stationery, type Invitation } from "@/lib/invitations";
import { useCatalog } from "./Catalog";
import LetteringCanvas from "./LetteringCanvas";
import { makeLayers } from "./lettering";
import InvitationPreview from "./InvitationPreview";
import { Flourish } from "../layout/Brand";
import "./gallery.css";

const savedKey = "getmyinvites-favorites";
const formats = [
  { id: "", label: "All designs", Icon: LayoutGrid },
  { id: "video", label: "Videos", Icon: Video },
  { id: "card", label: "Cards", Icon: Mail },
];

function Tile({ design, liked, favorite, preview, eager }: {
  design: Invitation; liked: boolean; favorite: () => void; preview: () => void; eager: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const [hovered, setHovered] = useState(false);
  const isVideo = design.type === "video";
  const local = !design.remote && (isVideo ? localVideo : stationery.find(card => card.slug === design.slug));
  return (
    <article className="tile" onMouseEnter={() => setHovered(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)}
      onMouseLeave={() => setHovered(false)}>
      <Link href={editorUrl(design)} aria-label={"Customize " + design.name} prefetch={false}>
        <div className="tile-art">
          <div className="tile-inner">
            {design.art && !broken ?
              <Image fill unoptimized loading={eager ? "eager" : "lazy"} alt="" src={design.art} onError={() => setBroken(true)}/> :
              <span className="art-label">{design.name}</span>}
            {hovered && design.preview && <video aria-hidden="true" autoPlay muted playsInline loop src={design.preview} />}
            {local && <LetteringCanvas small layers={makeLayers(local)} />}
          </div>
          {isVideo && <span className="video-tag"><Play size={12} fill="currentColor" />{design.duration || "Video"}</span>}
        </div>
        <div className="tile-title"><h3>{design.name}</h3><span>₹{design.price}</span></div>
        <p>{isVideo ? design.landscape ? "Landscape video" : "Vertical video" : "Digital card"}</p>
      </Link>
      <button className="save-design icon-button" aria-label={(liked ? "Unsave " : "Save ") + design.name}
        aria-pressed={liked} onClick={favorite}><Heart size={18} fill={liked ? "currentColor" : "none"}/></button>
      <button className="peek icon-button" aria-label={"Preview " + design.name} onClick={preview}>
        {isVideo ? <Play size={17} fill="currentColor"/> : <Eye size={19}/>}
      </button>
    </article>
  );
}

export default function Gallery({ featured = false }: { featured?: boolean }) {
  return featured ? <List featured /> : <FilteredCollection />;
}

function FilteredCollection() {
  const params = useSearchParams();
  return <List params={params} />;
}

function List({ featured, params }: { featured?: boolean; params?: URLSearchParams }) {
  const { videos, loadState, retry } = useCatalog();
  const [preview, setPreview] = useState<Invitation>();
  const [saved, setSaved] = useState<string[]>([]);
  const [warning, setWarning] = useState(false);
  const [tab, setTab] = useState("");
  const type = params?.get("type") || tab;
  const occasion = params?.get("occasion") || "";
  const savedOnly = params?.get("saved") === "1";
  const search = params?.get("q") || "";
  const sort = params?.get("sort") || "";
  const ratio = params?.get("ratio") || "";

  useEffect(() => {
    function sync() {
      try {
        const ids = JSON.parse(localStorage.getItem(savedKey) || "[]");
        if (Array.isArray(ids)) setSaved(ids);
      } catch { setWarning(true); }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function favorite(id: string) {
    const next = saved.includes(id) ? saved.filter(key => key !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(savedKey, JSON.stringify(next)); } catch { setWarning(true); }
  }

  function update(changes: Record<string, string>) {
    const query = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) query.set(key, value);
      else query.delete(key);
    }
    window.history.replaceState(null, "", query.size ? "/templates?" + query : "/templates");
  }

  const all: Invitation[] = [...stationery.slice(0, 3), ...videos, localVideo, ...stationery.slice(3)];
  const list = (featured && !type ? [stationery[0], videos.find(v => !v.landscape) || localVideo, stationery[1], stationery[2], stationery[4]] : all)
    .filter(d => (!type || type === d.type)
      && (!occasion || occasion === d.occasion)
      && (!savedOnly || saved.includes(designId(d)))
      && (!ratio || (ratio === "wide" ? d.landscape : !d.landscape))
      && [d.name, d.slug, d.description, d.occasion.replaceAll("-", " "), d.type].join(" ").toLowerCase().includes(search.toLowerCase().trim()));
  if (sort === "price") list.sort((a,b) => a.price - b.price);
  if (sort === "name") list.sort((a,b) => a.name.localeCompare(b.name));
  if (sort === "new") list.sort((a,b) => Number(b.remote) - Number(a.remote));
  const show = (items: Invitation[]) => items.map((d,i) => (
    <Tile key={designId(d)} design={d} eager={!featured && i < 5} liked={saved.includes(designId(d))}
      favorite={() => favorite(designId(d))} preview={() => setPreview(d)} />
  ));
  const portrait = list.filter(d => !d.landscape);
  const wide = list.filter(d => d.landscape);

  return (
    <>
      {!featured && <div className="collection-heading">
        <h1 className="section-title"><Flourish/>{savedOnly ? "Saved Invitations" : "Invitation Templates"}<Flourish/></h1>
        <p>{savedOnly ? "Your favorites are saved in this browser." : "Choose a design to personalize, or open a preview to see it first."}</p>
      </div>}
      <div className="gallery-tools">
        <div className="format-tabs">
          {formats.map(({id, label, Icon}) => (
            <button key={id} aria-pressed={type === id} onClick={() => featured ? setTab(id) : update({type:id, ratio:""})}>
              <Icon size={17}/>{label}
            </button>
          ))}
        </div>
        {!featured && <div className="gallery-filters">
          <label className="search-field"><Search size={17}/>
            <input type="search" aria-label="Search invitations" placeholder="Search templates" value={search} onChange={e => update({q:e.target.value})}/>
          </label>
          <select aria-label="Occasion" value={occasion} onChange={e => update({occasion:e.target.value})}>
            <option value="">All occasions</option>
            {occasions.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          {type !== "card" && <select aria-label="Layout" value={ratio} onChange={e => update({ratio:e.target.value})}>
            <option value="">All layouts</option>
            <option value="tall">Portrait</option><option value="wide">Landscape</option>
          </select>}
          <label className="sort-field"><ArrowUpDown size={16}/>
            <select aria-label="Sort templates" value={sort} onChange={e => update({sort:e.target.value})}>
              <option value="">Featured</option><option value="new">Newest</option>
              <option value="price">Price, low to high</option><option value="name">Name, A to Z</option>
            </select>
          </label>
        </div>}
      </div>
      {warning && <p role="status">Browser storage is unavailable. Favorites will only last until you leave this page.</p>}
      {!!portrait.length && <div className="tiles">{show(featured ? portrait.slice(0,5) : portrait)}</div>}
      {!featured && !!wide.length && <div className="tiles wide-tiles">{show(wide)}</div>}
      {loadState === "loading" && !featured && type !== "card" && <p className="gallery-status" role="status">Loading video invitations…</p>}
      {loadState === "error" && (!featured || type === "video") && type !== "card" && <p role="status" className="gallery-status">
        Some videos couldn’t load. <button onClick={retry}>Try again</button>
      </p>}
      {!list.length && loadState !== "loading" && (
        <div className="empty-gallery">
          <h2>{savedOnly && !saved.length ? "No saved invitations yet" : "No matching invitations"}</h2>
          <p>{savedOnly && !saved.length ? "Use the heart on any template to save it here." : "Try another occasion or a shorter search."}</p>
          <Link className="button" href="/templates">Browse all templates</Link>
        </div>
      )}
      {preview && <InvitationPreview design={preview} close={() => setPreview(undefined)} />}
    </>
  );
}
