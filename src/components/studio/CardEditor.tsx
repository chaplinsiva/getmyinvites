"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, Check, Eye, LayoutGrid, Maximize, Minus, Move, Palette, Pause, PenLine,
  Play, Plus, Redo2, RotateCcw, Save, SlidersHorizontal, Type, Undo2, Volume2, VolumeX,
} from "lucide-react";
import { localVideo, stationery, type Stationery } from "@/lib/invitations";
import { canvasHeight, canvasWidth, makeLayers, type Bounds, type Lettering } from "./lettering";
import LetteringCanvas from "./LetteringCanvas";
import StudioBar from "./StudioBar";
import StyleTools from "./StyleTools";
import DownloadMenu from "./DownloadMenu";
import Modal from "./Modal";

const tabs = [
  { name: "Details", icon: PenLine, title: "Invitation details" },
  { name: "Design", icon: LayoutGrid, title: "Choose a design" },
  { name: "Style", icon: Palette, title: "Text style" },
  { name: "Add text", icon: Type, title: "Add text" },
] as const;

const examples = [
  ["Aarav", "Diya", "12 December 2027 · 7:00 PM", "Lake Palace, Udaipur"],
  ["Rohan", "Priya", "24 November 2027 · 6:30 PM", "The City Palace, Jaipur"],
  ["Vikram", "Ananya", "18 January 2028 · 5:00 PM", "The Oberoi, Delhi"],
];

const snippets = ["With the blessings of our families", "|| श्री गणेशाय नमः ||", "Save the Date", "Dinner and dancing to follow", "RSVP by 1 November"];
const designs = [localVideo, ...stationery];
type State = { design: Stationery; layers: Lettering[] };
type Drag = { start: State; layer: Lettering; x: number; y: number };

function moveTo(design: Stationery, state: State): State {
  const defaults = makeLayers(design);
  const previous = makeLayers(state.design);
  return {
    design,
    layers: state.layers.map(l => {
      const base = previous.find(line => line.id === l.id);
      const next = defaults.find(line => line.id === l.id);
      if (!base || !next) return l;
      const isWording = l.id === "intro" || l.id === "message";
      return {
        ...l, y: next.y, color: next.color,
        font: l.font === base.font ? next.font : l.font,
        size: l.size === base.size ? next.size : l.size,
        text: isWording && l.text === base.text ? next.text : l.text,
      };
    }),
  };
}

export default function CardEditor({ initial }: { initial: Stationery }) {
  const [state, setState] = useState<State>(() => ({ design: initial, layers: makeLayers(initial) }));
  const { design, layers } = state;
  const [past, setPast] = useState<State[]>([]);
  const [future, setFuture] = useState<State[]>([]);
  const [selected, setSelected] = useState("");
  const [tab, setTab] = useState<typeof tabs[number]["name"]>("Details");
  const [zoom, setZoom] = useState(100);
  const [preview, setPreview] = useState(false);
  const [custom, setCustom] = useState("");
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState<State>();
  const layer = layers.find(l => l.id === selected) ?? layers.find(l => l.id === "first") ?? layers[0];
  const video = useRef<HTMLVideoElement>(null);
  const drag = useRef<Drag | null>(null);
  const boxes = useRef<Bounds[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const draftKey = "getmyinvites-draft-v1-" + initial.slug;

  useEffect(() => {
    function syncDraft() {
      try {
        const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
        const design = designs.find(d => d.slug === saved?.design?.slug);
        setDraft(design && Array.isArray(saved.layers) && saved.layers.length ? {design, layers:saved.layers} : undefined);
      } catch { /* Editing remains available without storage. */ }
    }
    syncDraft();
    window.addEventListener("storage", syncDraft);
    return () => window.removeEventListener("storage", syncDraft);
  }, [draftKey]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(timer);
  }, [notice]);

  function save() {
    try {
      localStorage.setItem(draftKey, JSON.stringify(state));
      setDraft(state);
      setNotice("Draft saved on this device");
    } catch { setNotice("Your browser couldn’t save this draft."); }
  }

  function commit(next: State, previous = state) {
    setPast(stack => [...stack.slice(-79), previous]);
    setFuture([]);
    setState(next);
  }
  function undo() {
    if (!past.length) return;
    setFuture([state,...future]);
    setState(past[past.length-1]);
    setPast(past.slice(0,-1));
  }
  function redo() {
    if (!future.length) return;
    setPast([...past,state]);
    setState(future[0]);
    setFuture(future.slice(1));
  }
  function patch(id: string, updates: Partial<Lettering>) {
    commit({ design, layers: layers.map(line => line.id === id ? { ...line, ...updates } : line) });
  }

  function changeTab(name: typeof tab, id?: string) {
    setTab(name);
    if (id) setSelected(id);
    if (name === "Style" && !id) setSelected(layer.id);
    if (name === "Design") setSelected("");
    panel.current?.scrollTo(0,0);
  }

  function add(text: string, font: Lettering["font"], size: number, copy?: Lettering) {
    const id = "custom-" + crypto.randomUUID();
    const line: Lettering = copy ? {...copy, id, label: copy.label + " copy", y:Math.min(copy.y + 4,95)} :
      { ...makeLayers(design)[0], id, text, font, size, label:"Extra text", y:design.end + 4, spacing:0 };
    commit({design, layers:[...layers,line]});
    changeTab("Style",id);
  }

  function point(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x:(e.clientX-rect.left)*canvasWidth/rect.width, y:(e.clientY-rect.top)*canvasHeight/rect.height };
  }
  function pointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    const {x,y} = point(e);
    const hit = [...boxes.current].reverse().find(b => x >= b.x-24 && x <= b.x+b.width+24 && y >= b.y-14 && y <= b.y+b.height+14);
    const target = layers.find(l => l.id === hit?.id);
    setSelected(target?.id || "");
    if (!target) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { start:state, layer:target, x,y };
  }
  function pointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !e.isPrimary) return;
    const pos = point(e);
    const { x,y,layer, start } = drag.current;
    const bound = (v:number) => Math.max(1,Math.min(99,v));
    const next = { ...layer, x:bound(layer.x+(pos.x-x)*100/canvasWidth), y:bound(layer.y+(pos.y-y)*100/canvasHeight) };
    setState({...start, layers:start.layers.map(l => l.id === layer.id ? next : l)});
  }
  function pointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !e.isPrimary) return;
    const { start, layer } = drag.current;
    if (state !== start) commit(state, start);
    else changeTab("Style", layer.id);
    drag.current = null;
  }

  return (
    <div className="studio">
      <StudioBar name={design.name}>
        <button className="icon-button" title="Undo" aria-label="Undo" disabled={!past.length} onClick={undo}><Undo2 size={19}/></button>
        <button className="icon-button" title="Redo" aria-label="Redo" disabled={!future.length} onClick={redo}><Redo2 size={19}/></button>
        <button className="icon-button" title="Save draft on this device" aria-label="Save draft" onClick={save}><Save size={18}/></button>
        <button className="button secondary preview-button" aria-label="Preview invitation"
          onClick={() => { video.current?.pause(); setPreview(true); }}><Eye size={18}/><span>Preview</span></button>
        <DownloadMenu design={design} layers={layers}/>
      </StudioBar>
      <div className="workspace">
        <nav className="studio-tabs" aria-label="Editing tools">
          {tabs.map(({ name, icon:Icon }) => <button key={name} onClick={() => changeTab(name)} aria-pressed={tab === name}>
            <Icon size={21}/>{name}
          </button>)}
        </nav>
        <aside className="inspector" ref={panel} aria-label="Personalize">
          <div key={tab} className="inspector-inner">
            <div className="inspector-title"><h2>{tabs.find(t => t.name === tab)?.title}</h2>
              <button className="icon-button" title="Reset this design" aria-label="Reset this design"
                onClick={() => { commit({design, layers:makeLayers(design)}); setSelected(""); setNotice("Design reset. Use Undo to restore your edits."); }}>
                <RotateCcw size={16}/>
              </button>
            </div>
            {tab === "Details" && <>
              <p>Edit the wording or drag text on the invitation.</p>
              {draft && draft !== state && <button className="draft-link" onClick={() => commit(draft)}>Restore saved draft <ArrowRight size={15}/></button>}
              <div className="studio-fields">
                {layers.map(l => <div className="detail-field" key={l.id}>
                  <label htmlFor={l.id}>{l.label}</label>
                  <div>
                    {l.text.includes("\n") ?
                      <textarea id={l.id} value={l.text} onFocus={() => setSelected(l.id)} onChange={e => patch(l.id,{text:e.target.value})}/> :
                      <input id={l.id} type="text" value={l.text} onFocus={() => setSelected(l.id)} onChange={e => patch(l.id,{text:e.target.value})}/>}
                    <button aria-label={"Style " + l.label} title="Text style" onClick={() => changeTab("Style",l.id)}><SlidersHorizontal size={16}/></button>
                  </div>
                </div>)}
              </div>
              <button className="button secondary full" onClick={() => changeTab("Add text")}><Plus size={17}/>Add text</button>
              <details className="samples"><summary>Sample details</summary>
                {examples.map(([first,second,date,venue]) => (
                  <button key={first} onClick={() => {
                    const fields: Record<string,string> = {first,second,date,venue};
                    commit({design, layers:layers.map(l => ({...l,text:fields[l.id] || l.text}))});
                  }}>{first} &amp; {second}</button>
                ))}
              </details>
            </>}
            {tab === "Style" && <StyleTools layer={layer} layers={layers} select={setSelected}
              patch={change => patch(layer.id, change)} duplicate={() => add(layer.text,layer.font,layer.size,layer)}
              remove={() => { commit({design,layers:layers.filter(l => l.id !== layer.id)}); setSelected(""); changeTab("Details"); }} />}
            {tab === "Add text" && <div className="studio-fields">
              <label>Your message<textarea rows={3} placeholder="Type your message" value={custom} onChange={e => setCustom(e.target.value)}/></label>
              <button className="button" onClick={() => { add(custom.trim() || "Your message", "Playfair", 18); setCustom(""); }}><Plus size={18}/>Add message</button>
              <div className="add-options">
                <button onClick={() => add("Heading","Great Vibes",48)}>Add a heading</button>
                <button onClick={() => add("Subheading","Cinzel",24)}>Add a subheading</button>
                <button onClick={() => add("Body text","Montserrat",15)}>Add body text</button>
              </div>
              <h3>Wedding phrases</h3>
              <div className="phrases">{snippets.map(t => <button key={t} onClick={() => add(t,t.startsWith("||") ? "Rozha One" : "Playfair",17)}>{t}<Plus size={16}/></button>)}</div>
            </div>}
            {tab === "Design" && <>
              <p>Switch designs and keep your wording.</p>
              <div className="design-options">
                {designs.map(d => <button key={d.slug} aria-pressed={design.slug === d.slug} onClick={() => commit(moveTo(d,state))}>
                  <Image src={d.art} width={125} height={180} alt="" unoptimized/>
                  {design.slug === d.slug && <Check size={16}/>}
                  {d.type === "video" && <Play size={18} fill="currentColor"/>}
                  {d.name}
                </button>)}
              </div>
              <Link className="text-link" href="/templates?type=video">Open video collection <ArrowRight size={16}/></Link>
            </>}
          </div>
        </aside>
        <section className="stage" aria-label="Live preview">
          <div className="stage-scroll">
            <div className="paper" style={{height:zoom + "%", aspectRatio:"143/256", backgroundImage:'url("' + design.art + '")'}}
              onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
              {design.preview && <video ref={video} src={design.preview} muted={muted} playsInline autoPlay loop
                onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />}
              <LetteringCanvas layers={layers} boxes={boxes} selected={selected}/>
              <div className="watermark" aria-hidden="true">GetMyInvites.com</div>
            </div>
          </div>
          <div className="stage-tools">
            {design.preview && <>
              <button className="icon-button" aria-label={playing ? "Pause" : "Play"} onClick={() => playing ? video.current?.pause() : video.current?.play()}>
                {playing ? <Pause/> : <Play/>}</button>
              <button className="icon-button" aria-label={muted ? "Unmute" : "Mute"} onClick={() => setMuted(!muted)}>{muted ? <VolumeX/> : <Volume2/>}</button>
              <button className="icon-button" aria-label="Restart video" onClick={() => { if (video.current) video.current.currentTime = 0; }}><RotateCcw/></button>
            </>}
            <button className="icon-button" aria-label="Zoom out" onClick={() => setZoom(zoom-10)} disabled={zoom <= 50}><Minus/></button>
            <button title="Fit invitation" onClick={() => setZoom(100)}>{zoom}%</button>
            <button className="icon-button" aria-label="Zoom in" onClick={() => setZoom(zoom+10)} disabled={zoom >= 180}><Plus/></button>
            <button className="icon-button" aria-label="Enlarge preview" onClick={() => { video.current?.pause(); setPreview(true); }}><Maximize/></button>
          </div>
          <span className="stage-hint"><Move size={15}/> Drag text to move</span>
        </section>
      </div>
      {notice && <div className="studio-notice" role="status">{notice}</div>}
      {preview && <Modal close={() => setPreview(false)} title={design.name} className="large-preview">
        <div className="preview-art" style={{backgroundImage:'url("' + design.art + '")'}}>
          {design.preview && <video src={design.preview} autoPlay muted={muted} loop playsInline controls/>}
          <LetteringCanvas layers={layers} />
          <div className="watermark">GetMyInvites.com</div>
        </div>
      </Modal>}
    </div>
  );
}
