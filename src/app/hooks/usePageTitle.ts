"use client";

import { useEffect } from "react";

/** Tab title for pages whose name is only known in the browser. */
export function usePageTitle(title?: string | null) {
  useEffect(() => {
    if (title) document.title = `${title} · MusicAula`;
  }, [title]);
}
