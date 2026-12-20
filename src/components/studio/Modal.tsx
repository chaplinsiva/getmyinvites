"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export default function Modal({ children, title, close, className = "" }: {
  children: ReactNode; title: string; close: () => void; className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className={"modal " + className} aria-label={title}
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      onCancel={e => { e.preventDefault(); close(); }}>
      <div className="modal-body">
        <button className="icon-button modal-close" aria-label="Close" onClick={close}><X size={20}/></button>
        {children}
      </div>
    </dialog>
  );
}
