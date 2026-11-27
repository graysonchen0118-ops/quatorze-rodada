"use client";

import { useEffect } from "react";

/** Publica a rolagem como variável CSS: cada camada usa a sua velocidade. */
export function useParallax() {
  useEffect(() => {
    let raf = 0;
    const set = () => {
      raf = 0;
      document.documentElement.style.setProperty("--sy", String(window.scrollY));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(set);
    };
    set();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
}
