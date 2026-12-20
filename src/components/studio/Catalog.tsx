"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { fromCatalog, type Invitation } from "@/lib/invitations";

type Catalog = {
  videos: Invitation[];
  loadState: "loading" | "ready" | "error";
  retry: () => void;
};

const CatalogContext = createContext<Catalog | null>(null);

export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error("Missing invitation catalog");
  return catalog;
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [videos, setVideos] = useState<Invitation[]>([]);
  const [loadState, setLoadState] = useState<Catalog["loadState"]>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/frameflow/templates", { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        setVideos(data.templates.map(fromCatalog));
        setLoadState("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setLoadState("error"); });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setLoadState("loading");
    setAttempt(n => n + 1);
  }

  return <CatalogContext.Provider value={{videos,loadState,retry}}>{children}</CatalogContext.Provider>;
}
