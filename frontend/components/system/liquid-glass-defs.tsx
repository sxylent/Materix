"use client";

import { useEffect } from "react";

/*
  Peta displacement untuk pembiasan tepi. SVG ini diregangkan mengikuti ukuran
  elemen (preserveAspectRatio="none"), jadi satu filter cukup untuk semua
  panel. Gradien merah (sumbu X) dan biru (sumbu Y) membengkokkan latar di tepi;
  bagian tengah abu-abu 50% berarti tidak ada distorsi.
*/
const MAP = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs>
      <linearGradient id="r" x1="100%" y1="0%" x2="0%" y2="0%">
        <stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="#f00"/>
      </linearGradient>
      <linearGradient id="b" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#000"/><stop offset="100%" stop-color="#00f"/>
      </linearGradient>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4"/>
      </filter>
    </defs>
    <rect width="100" height="100" fill="#000"/>
    <rect width="100" height="100" fill="url(#r)"/>
    <rect width="100" height="100" fill="url(#b)" style="mix-blend-mode:difference"/>
    <rect x="9" y="9" width="82" height="82" rx="14" fill="hsl(0 0% 50% / .93)" filter="url(#soft)"/>
  </svg>`,
);
const MAP_URI = `data:image/svg+xml,${MAP}`;

/**
 * Pasang SATU KALI di app/layout.tsx (di dalam <body>).
 *
 * - Menyediakan filter #lg-refract dan #lg-refract-strong yang dipakai kelas
 *   `liquid-glass-refract` / `liquid-glass-refract-strong` di globals.css.
 * - Menandai <html data-liquid-refraction> hanya di browser Chromium, karena
 *   Safari dan Firefox belum mendukung filter SVG pada backdrop-filter.
 *   Di browser lain kelas `liquid-glass` otomatis tampil sebagai blur + tint.
 */
export function LiquidGlassDefs() {
  useEffect(() => {
    const ua = navigator.userAgent;
    const isChrome = /Chrome\//.test(ua) && !/(Edg|OPR)\//.test(ua);
    const isEdge = /Edg\//.test(ua);
    const supported = isChrome || isEdge;
    if (!supported) return;
    const root = document.documentElement;
    root.setAttribute("data-liquid-refraction", "");
    return () => root.removeAttribute("data-liquid-refraction");
  }, []);

  return (
    <svg
      aria-hidden
      focusable="false"
      width="0"
      height="0"
      className="pointer-events-none absolute size-0"
    >
      <defs>
        {[
          { id: "lg-refract", scale: 18 },
          { id: "lg-refract-strong", scale: 36 },
        ].map(({ id, scale }) => (
          <filter
            key={id}
            id={id}
            x="0"
            y="0"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={MAP_URI}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={scale}
              xChannelSelector="R"
              yChannelSelector="B"
            />
          </filter>
        ))}
      </defs>
    </svg>
  );
}
