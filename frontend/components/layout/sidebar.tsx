import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { NavList } from "@/components/layout/nav-list";

export function Sidebar() {
  return (
    <aside className="liquid-glass-panel liquid-glass-sidebar sticky top-0 hidden h-dvh w-64 shrink-0 flex-col lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-5">
        <Logo size="sm" showWordmark={false} />
        <div className="leading-tight">
          <p className="font-display text-sm font-semibold text-sidebar-fg">
            Materix
          </p>
          <p className="text-[11px] text-sidebar-muted">
            Academic File Management
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4" data-lenis-prevent>
        <NavList />
      </div>

      <div className="border-t border-sidebar-border px-5 py-4">
        <p className="text-[11px] text-sidebar-muted">
          v0.1.0 · Penyimpanan lokal
        </p>
        <Link
          href="/settings"
          className="mt-1 inline-block text-[11px] font-medium text-brand transition-colors hover:text-brand-hover"
        >
          Lihat pengaturan
        </Link>
      </div>
    </aside>
  );
}
