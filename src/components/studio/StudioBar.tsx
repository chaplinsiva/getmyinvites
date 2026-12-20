import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import Brand from "@/components/layout/Brand";
import type { ReactNode } from "react";

export default function StudioBar({ name, children }: { name: string; children: ReactNode }) {
  return (
    <header className="studio-bar">
      <div className="studio-brand">
        <Link href="/templates" className="icon-button" aria-label="Back to templates"><ChevronLeft size={21}/></Link>
        <Brand />
      </div>
      <h1>{name}</h1>
      <div className="studio-actions">{children}</div>
    </header>
  );
}
