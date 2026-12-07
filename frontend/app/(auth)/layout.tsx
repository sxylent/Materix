import { Vault } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { GuestGate } from "@/components/layout/guest-gate";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-zinc-50">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Vault className="size-5" aria-hidden />
          </span>
          <span className="text-lg font-semibold text-zinc-900">CampusVault</span>
        </Link>
        <GuestGate>{children}</GuestGate>
      </div>
      <p className="pb-6 text-center text-xs text-zinc-400">
        Penyimpanan lokal · Tanpa API eksternal
      </p>
    </div>
  );
}
