"use client";

import { ChevronDown, LogOut, Menu, Search, Settings, UserRound, Vault } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { NavList } from "@/components/layout/nav-list";
import { pageTitleFor } from "@/components/layout/nav-items";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";

export function Header() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, loading, logout } = useAuth();
  const title = pageTitleFor(pathname);

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur lg:px-8">
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Buka navigasi"
          >
            <Menu className="size-5" aria-hidden />
          </Button>
        </DialogTrigger>
        <DialogContent className="left-0 top-0 h-dvh w-72 max-w-[85vw] translate-x-0 translate-y-0 rounded-none border-y-0 border-l-0 p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Navigasi utama</DialogTitle>
            <DialogDescription>Menu halaman CampusVault.</DialogDescription>
          </DialogHeader>
          <div className="flex h-16 items-center gap-2.5 border-b border-zinc-100 px-5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Vault className="size-4.5" aria-hidden />
            </span>
            <p className="text-sm font-semibold text-zinc-900">CampusVault</p>
          </div>
          <div className="px-3 py-4">
            <NavList variant="light" onNavigate={() => setMobileOpen(false)} />
          </div>
        </DialogContent>
      </Dialog>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-semibold text-zinc-900">{title}</h2>
      </div>

      <Link
        href="/search"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
      >
        <Search className="size-4" aria-hidden />
        <span className="hidden sm:inline">Cari dokumen...</span>
        <span className="sr-only sm:hidden">Cari dokumen</span>
      </Link>

      {loading ? (
        <Skeleton className="size-9 rounded-full" />
      ) : user ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="h-9 gap-2 px-2 text-sm"
              aria-label="Menu akun"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-32 truncate font-medium text-zinc-700 md:inline">
                {user.name}
              </span>
              <ChevronDown className="size-4 text-zinc-400" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="normal-case">
              <span className="block truncate text-sm font-medium text-zinc-900">
                {user.name}
              </span>
              <span className="block truncate text-xs font-normal text-zinc-500">
                {user.email}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <UserRound className="size-4" aria-hidden />
                Profil
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <Settings className="size-4" aria-hidden />
                Pengaturan
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                void logout();
              }}
            >
              <LogOut className="size-4" aria-hidden />
              Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button asChild variant="secondary" size="sm">
          <Link href="/login">Masuk</Link>
        </Button>
      )}
    </header>
  );
}
