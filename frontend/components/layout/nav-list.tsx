"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";

import { isNavItemActive, navItems } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

interface NavListProps {
  onNavigate?: () => void;
  variant?: "dark" | "light";
}

export function NavList({ onNavigate }: NavListProps) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const hasPositionedIndicatorRef = useRef(false);
  const [indicator, setIndicator] = useState<{ top: number; height: number } | null>(null);
  const [animateIndicator, setAnimateIndicator] = useState(false);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const updateIndicator = () => {
      const activeLink = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (!activeLink) return;

      setIndicator({ top: activeLink.offsetTop, height: activeLink.offsetHeight });
      setAnimateIndicator(hasPositionedIndicatorRef.current);
      hasPositionedIndicatorRef.current = true;
    };

    updateIndicator();
    const resizeObserver = new ResizeObserver(updateIndicator);
    resizeObserver.observe(nav);
    return () => resizeObserver.disconnect();
  }, [pathname]);

  return (
    <nav ref={navRef} aria-label="Navigasi utama" className="relative space-y-1">
      {indicator && (
        <span
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 z-0 rounded-lg liquid-glass-inset shadow-warm",
            animateIndicator &&
              "transition-[transform,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          )}
          style={{
            height: indicator.height,
            transform: `translate3d(0, ${indicator.top}px, 0)`,
          }}
          aria-hidden
        >
          <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand" />
        </span>
      )}
      {navItems.map((item) => {
        const active = isNavItemActive(pathname, item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative z-10 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
              active
                ? "text-coral-800"
                : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-fg",
            )}
          >
            <Icon
              className={cn(
                "size-4.5",
                active ? "text-brand" : "text-fg-subtle",
              )}
              aria-hidden
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
