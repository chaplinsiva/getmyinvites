"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { editorUrl, localVideo, stationery, type Invitation } from "@/lib/invitations";
import LetteringCanvas from "./LetteringCanvas";
import { makeLayers } from "./lettering";
import Modal from "./Modal";

export default function InvitationPreview({ design, close }: { design: Invitation; close: () => void }) {
  const art = design.type === "video" ? localVideo : stationery.find(s => s.slug === design.slug);
  const [failed, setFailed] = useState(false);
  return (
    <Modal close={close} title={design.name} className={design.landscape ? "wide-preview" : ""}>
      <div className="preview-art" style={{ backgroundImage: 'url("' + design.art + '")' }}>
        {design.preview && !failed && <video aria-label="Invitation preview" autoPlay playsInline controls loop
          src={design.preview} poster={design.art} onError={() => setFailed(true)} />}
        {!design.remote && art && <LetteringCanvas layers={makeLayers(art)} />}
        {failed && <span className="preview-error">Video unavailable</span>}
      </div>
      <div className="preview-footer">
        <h2>{design.name}</h2>
        <Link className="button" href={editorUrl(design)} onClick={close}>Use this template <ArrowRight size={17}/></Link>
      </div>
    </Modal>
  );
}
