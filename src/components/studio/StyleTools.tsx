import { AlignCenter, AlignLeft, AlignRight, Bold, Copy, Italic, Blend, Trash2 } from "lucide-react";
import { typefaces, type Lettering } from "./lettering";

const palette = ["#a1294c", "#70202e", "#a76a26", "#633530", "#105644", "#253359", "#272221", "#fff1cd", "#ffffff"];

export default function StyleTools({ layers, layer, select, patch, duplicate, remove }: {
  layers: Lettering[];
  layer: Lettering;
  select: (id: string) => void;
  patch: (change: Partial<Lettering>) => void;
  duplicate: () => void;
  remove: () => void;
}) {
  return (
    <div className="studio-fields">
      <label>Text layer
        <select value={layer.id} onChange={e => select(e.target.value)}>
          {layers.map(l => <option value={l.id} key={l.id}>{l.label} · {l.text.slice(0,24)}</option>)}
        </select>
      </label>
      <label>Wording
        <textarea rows={2} value={layer.text} onChange={e => patch({ text: e.target.value })}/>
      </label>
      <div className="tool-row">
        <label>Typeface
          <select value={layer.font} onChange={e => patch({ font: e.target.value as Lettering["font"] })}>
            {Object.entries(typefaces).map(([name, font]) => <option key={name} style={{fontFamily:font}}>{name}</option>)}
          </select>
        </label>
        <label>Size
          <input type="number" min="6" max="120" value={layer.size || ""} onChange={e => patch({size:Math.min(120,Math.max(0,Number(e.target.value)))})}
            onBlur={() => { if (layer.size < 6) patch({size:6}); }}/>
        </label>
      </div>
      <div className="tool-buttons">
        <button title="Bold" aria-pressed={layer.bold} onClick={() => patch({bold:!layer.bold})}><Bold/></button>
        <button title="Italic" aria-pressed={layer.italic} onClick={() => patch({italic:!layer.italic})}><Italic/></button>
        <button title="Text shadow" aria-pressed={layer.shadow} onClick={() => patch({shadow:!layer.shadow})}><Blend/></button>
        {(["left","center","right"] as const).map((align,i) => {
          const Icon = [AlignLeft, AlignCenter, AlignRight][i];
          return <button key={align} title={"Align " + align} aria-pressed={layer.align === align} onClick={() => patch({align})}><Icon/></button>;
        })}
      </div>
      <fieldset><legend>Text color</legend>
        <div className="swatches">
          {palette.map(color => <button key={color} title={color} style={{background:color}}
            aria-pressed={color === layer.color} onClick={() => patch({color})}/>)}
          <input aria-label="Custom text color" type="color" value={layer.color} onChange={e => patch({color:e.target.value})}/>
        </div>
      </fieldset>
      <label>Letter case
        <select value={layer.transform} onChange={e => patch({transform:e.target.value as Lettering["transform"]})}>
          <option value="none">Original</option><option value="uppercase">UPPERCASE</option><option value="lowercase">lowercase</option>
        </select>
      </label>
      {(["spacing","x","y"] as const).map((key,i) => (
        <label key={key} className="slider-field">{["Letter spacing", "Horizontal position", "Vertical position"][i]}
          <input type="range" min={i ? 1 : -3} max={i ? 99 : 12} step={0.5} value={layer[key]}
            onChange={e => patch({[key]:Number(e.target.value)})}/>
        </label>
      ))}
      <div className="tool-buttons">
        <button onClick={duplicate}><Copy/>Duplicate</button>
        <button disabled={layers.length === 1} onClick={remove}><Trash2/>Delete</button>
      </div>
    </div>
  );
}
