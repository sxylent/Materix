import { Vault } from "lucide-react";
import Link from "next/link";

import { NavList } from "@/components/layout/nav-list";

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white">
          <Vault className="size-4.5" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-sidebar-fg">CampusVault</p>
          <p className="text-[11px] text-sidebar-muted">Academic File Management</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <NavList />
      </div>

      <div className="border-t border-sidebar-border px-5 py-4">
        <p className="text-[11px] text-sidebar-muted">v0.1.0 · Penyimpanan lokal</p>
        <Link
          href="/settings"
          className="mt-1 inline-block text-[11px] font-medium text-sidebar-accent transition-colors hover:text-sidebar-fg"
        >
          Lihat pengaturan
        </Link>
      </div>
    </aside>
  );
}
