"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isNavItemActive, navItems } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

interface NavListProps {
  onNavigate?: () => void;
  variant?: "dark" | "light";
}

export function NavList({ onNavigate, variant = "dark" }: NavListProps) {
  const pathname = usePathname();
  const dark = variant === "dark";

  return (
    <nav aria-label="Navigasi utama" className="space-y-1">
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
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
              dark
                ? cn(
                    active
                      ? "bg-sidebar-active text-sidebar-fg"
                      : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-fg",
                    "focus-visible:outline-sidebar-accent",
                  )
                : cn(
                    active
                      ? "bg-brand-soft text-brand-hover"
                      : "text-fg-secondary hover:bg-surface-muted hover:text-fg",
                    "focus-visible:outline-brand",
                  ),
            )}
          >
            <Icon
              className={cn(
                "size-4.5",
                dark
                  ? active
                    ? "text-sidebar-accent"
                    : "text-sidebar-muted"
                  : active
                    ? "text-brand"
                    : "text-fg-subtle",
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
