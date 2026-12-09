import { Suspense, type ReactNode } from "react";

import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthGate } from "@/components/layout/auth-gate";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex min-h-dvh bg-zinc-50">
        <Suspense
          fallback={
            <div className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar lg:block" />
          }
        >
          <Sidebar />
        </Suspense>
        <div className="flex min-w-0 flex-1 flex-col">
          <Suspense
            fallback={
              <div className="h-16 border-b border-zinc-200 bg-white" />
            }
          >
            <Header />
          </Suspense>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8 lg:py-8">
            <AuthGate>{children}</AuthGate>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
