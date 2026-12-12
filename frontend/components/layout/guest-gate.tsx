"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";

export function GuestGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user !== null) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  if (loading || user !== null) {
    return (
      <div className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract w-full space-y-3 rounded-2xl p-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  return <>{children}</>;
}
