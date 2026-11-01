"use client";

import { useEffect, useRef, useState } from "react";

export default function IslandCanvas() {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/island/scene").then(({ createIslandScene }) => {
      if (cancelled || !container.current) return;
      dispose = createIslandScene(container.current, () => setReady(true));
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 transition-opacity duration-[1500ms] ${ready ? "opacity-100" : "opacity-0"}`}
      ref={container}
    />
  );
}
