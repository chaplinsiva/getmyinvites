"use client";

import { ImagePlus } from "lucide-react";
import { useState } from "react";
import type { FrameflowControlSchema } from "@/lib/frameflow";
import type { FrameflowSandboxHandle } from "./FrameflowSandbox";

export type ControlPatch = Parameters<FrameflowSandboxHandle["applyPatch"]>[0];

export function EasyEditorInspector({ controls, onChange }: {
  controls: FrameflowControlSchema[];
  onChange: (patch: ControlPatch) => void;
}) {
  const [error, setError] = useState("");
  const [files, setFiles] = useState<Record<string, string>>({});

  function upload(key: string, file: File) {
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      setFiles(prev => ({...prev, [key]:file.name}));
      onChange({ key, fileDataUrl:String(reader.result), fileName:file.name, fileType:file.type });
    };
    reader.onerror = () => setError("This image could not be opened. Try a different photo.");
    reader.readAsDataURL(file);
  }

  function field(c: FrameflowControlSchema) {
    const id = "mmi-" + c.key;
    const update = (value: ControlPatch["value"]) => onChange({ key:c.key, value });
    switch (c.kind) {
      case "file":
        return <div className="upload">
          <ImagePlus size={23}/><span>{files[c.key] || "Choose a photo"}</span>
          <input id={id} type="file" accept="image/*" onChange={e => {
            const file = e.target.files?.[0];
            if (file) upload(c.key, file);
          }}/>
        </div>;
      case "textarea":
        return <textarea id={id} rows={3} value={String(c.value ?? "")} onChange={e => update(e.target.value)}/>;
      case "select":
        return <select id={id} value={String(c.value ?? "")} onChange={e => update(e.target.value)}>
          {c.options?.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>;
      case "checkbox":
        return <input type="checkbox" id={id} checked={Boolean(c.value)} onChange={e => update(e.target.checked)}/>;
      case "number":
      case "range":
        return <input id={id} type={c.kind} value={Number(c.value)} min={c.min} max={c.max} step={c.step}
          onChange={e => update(Number(e.target.value))}/>;
      default:
        return <input id={id} type={c.kind} value={String(c.value ?? "")} onChange={e => update(e.target.value)}/>;
    }
  }

  return (
    <div className="studio-fields video-fields">
      {error && <p role="alert">{error}</p>}
      {controls.map(c => (
        <label key={c.key} className={"field-" + c.kind} htmlFor={"mmi-" + c.key}>
          {c.label}{c.kind === "range" && <span>{c.value}</span>}
          {field(c)}
        </label>
      ))}
    </div>
  );
}
