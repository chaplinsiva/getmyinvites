import { Suspense } from "react";
import Gallery from "@/components/studio/Gallery";
import { CatalogProvider } from "@/components/studio/Catalog";

export default function Templates() {
  return (
    <div className="wrap collection">
      <Suspense fallback={<p role="status">Loading invitations…</p>}>
        <CatalogProvider><Gallery /></CatalogProvider>
      </Suspense>
    </div>
  );
}
