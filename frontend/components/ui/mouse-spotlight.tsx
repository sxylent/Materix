"use client";

import { useEffect } from "react";

const SURFACE_SELECTOR = [
  ".liquid-glass",
  ".liquid-glass-panel",
  ".liquid-glass-hero",
  ".liquid-glass-inset",
  ".liquid-glass-control",
  ".liquid-glass-empty-state",
  ".organizer-review-item",
].join(",");

/** Sidebar & navbar tidak ikut efek spotlight. */
const CHROME_SELECTOR = ".liquid-glass-sidebar, .liquid-glass-header";

const SIDEBAR_SELECTOR = ".liquid-glass-sidebar";
const HEADER_SELECTOR = ".liquid-glass-header";

/**
 * Jarak maksimum kursor ke tepi permukaan agar permukaan itu ikut menyala.
 * Sengaja pendek: glow hanya muncul saat kursor benar-benar mendekat.
 */
const SPOT_RADIUS = 170;

/** Saat kursor di atas sidebar, jangkauan lebih pendek lagi. */
const CHROME_RADIUS = 90;

/** Diameter gradient. Pusatnya SELALU tepat di posisi kursor. */
const SPOT_SIZE = 420;

/** Batas jumlah permukaan yang menyala bersamaan, untuk menjaga performa. */
const MAX_LIT = 16;

function glowAt(x: number, y: number) {
  return `radial-gradient(${SPOT_SIZE}px circle at ${x}px ${y}px, rgba(255, 110, 165, 0.26) 0%, rgba(255, 148, 188, 0.14) 38%, rgba(255, 160, 196, 0) 72%)`;
}

function isTouch(event: Event) {
  return (
    event instanceof PointerEvent &&
    event.pointerType !== "" &&
    event.pointerType !== "mouse" &&
    event.pointerType !== "pen"
  );
}

/**
 * Satu listener global: menempelkan "mouse spotlight" pink ke setiap permukaan
 * kaca yang berada dalam jangkauan kursor. Pusat glow selalu mengikuti kursor
 * apa adanya (tidak digeser/dipaku ke tepi elemen), sehingga cahaya terasa
 * benar-benar berasal dari kursor dan ikut bergerak saat kursor bergerak.
 */
export function MouseSpotlight() {
  useEffect(() => {
    // Perangkat sentuh tidak pernah menampilkan glow; hentikan di sini agar
    // tidak memasang listener dan MutationObserver yang tidak perlu.
    if (
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches ||
        navigator.maxTouchPoints > 0)
    ) {
      return;
    }
    let surfaces: HTMLElement[] = [];
    let surfacesDirty = true;
    let frame = 0;
    let point: { x: number; y: number; limit: number } | null = null;

    /** Nilai `--lg-glow` yang sedang terpasang per elemen. */
    const lit = new Map<HTMLElement, string>();

    function collectSurfaces() {
      surfaces = Array.from(
        document.querySelectorAll<HTMLElement>(SURFACE_SELECTOR),
      ).filter((el) => !el.closest(CHROME_SELECTOR));
      surfacesDirty = false;
    }

    function unlight(el: HTMLElement) {
      el.style.removeProperty("--lg-glow");
      lit.delete(el);
    }

    function clearAll() {
      if (lit.size === 0) return;
      for (const el of Array.from(lit.keys())) unlight(el);
    }

    /** Jarak kursor ke tepi terdekat elemen (0 bila kursor di dalam). */
    function distanceTo(rect: DOMRect, px: number, py: number) {
      if (rect.width === 0 || rect.height === 0) return Infinity;
      const dx = Math.max(rect.left - px, 0, px - rect.right);
      const dy = Math.max(rect.top - py, 0, py - rect.bottom);
      return Math.hypot(dx, dy);
    }

    function paint() {
      frame = 0;
      if (!point) {
        clearAll();
        return;
      }
      if (surfacesDirty) collectSurfaces();

      const { x, y, limit } = point;

      const candidates: { el: HTMLElement; rect: DOMRect; distance: number }[] =
        [];

      for (const el of surfaces) {
        const rect = el.getBoundingClientRect();
        const distance = distanceTo(rect, x, y);
        if (distance > limit) continue;
        candidates.push({ el, rect, distance });
      }

      candidates.sort((a, b) => a.distance - b.distance);
      if (candidates.length > MAX_LIT) candidates.length = MAX_LIT;

      for (const { el, rect } of candidates) {
        // Koordinat kursor apa adanya relatif terhadap elemen. Tidak di-clamp:
        // kalau kursor menjauh, glow ikut memudar dan bergerak, bukan berhenti
        // menempel di tepi elemen.
        const value = glowAt(x - rect.left, y - rect.top);

        if (lit.get(el) === value) continue;
        el.style.setProperty("--lg-glow", value);
        lit.set(el, value);
      }

      if (lit.size > 0) {
        const keep = new Set(candidates.map((c) => c.el));
        for (const el of Array.from(lit.keys())) {
          if (!keep.has(el)) unlight(el);
        }
      }
    }

    function schedule() {
      if (!point) return;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    function onMove(event: Event) {
      if (isTouch(event)) return;

      const target = event.target instanceof Element ? event.target : null;

      // Navbar: tidak ada glow sama sekali (konten di bawahnya ikut gelap).
      if (target?.closest(HEADER_SELECTOR)) {
        point = null;
        if (frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        clearAll();
        return;
      }

      // Sidebar: elemen sidebar sendiri tidak pernah jadi target, tetapi
      // kursor di atasnya tetap boleh menyalakan kartu yang berdekatan.
      const overSidebar = Boolean(target?.closest(SIDEBAR_SELECTOR));

      let x = 0;
      let y = 0;
      if (event instanceof MouseEvent) {
        x = event.clientX;
        y = event.clientY;
      }

      point = { x, y, limit: overSidebar ? CHROME_RADIUS : SPOT_RADIUS };
      schedule();
    }

    function onLeave() {
      point = null;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      clearAll();
    }

    function onResize() {
      surfacesDirty = true;
      schedule();
    }

    function onScroll() {
      schedule();
    }

    const observer = new MutationObserver(() => {
      surfacesDirty = true;
      schedule();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });

    // Capture phase: pointermove cukup; mousemove dihapus karena pointermove
    // sudah menangkap gerakan mouse di browser modern.
    const capture = { capture: true, passive: true } as const;
    document.addEventListener("pointermove", onMove, capture);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      observer.disconnect();
      document.removeEventListener("pointermove", onMove, capture);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      if (frame) cancelAnimationFrame(frame);
      clearAll();
    };
  }, []);

  return null;
}
