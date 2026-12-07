import { Vault } from "lucide-react";
import Link from "next/link";

import { NavList } from "@/components/layout/nav-list";

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-zinc-100 px-5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <Vault className="size-4.5" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-zinc-900">CampusVault</p>
          <p className="text-[11px] text-zinc-500">Academic File Management</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <NavList />
      </div>

      <div className="border-t border-zinc-100 px-5 py-4">
        <p className="text-[11px] text-zinc-400">v0.1.0 · Penyimpanan lokal</p>
        <Link
          href="/settings"
          className="mt-1 inline-block text-[11px] font-medium text-indigo-600 hover:text-indigo-700"
        >
          Lihat pengaturan
        </Link>
      </div>
    </aside>
  );
}
