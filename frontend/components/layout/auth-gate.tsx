"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { Kopi } from "@/components/mascot/kopi";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user === null) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-10 lg:px-8">
        <Kopi pose="loading" size="sm" />
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-4 w-80" />
        <div className="grid gap-4 pt-4 md:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (user === null) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center px-4">
        <p className="text-sm text-fg-muted">Mengarahkan ke halaman masuk...</p>
      </div>
    );
  }

  return <>{children}</>;
}
