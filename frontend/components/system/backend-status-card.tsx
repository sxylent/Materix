"use client";

import { useEffect, useState } from "react";

import { ApiError, apiFetch } from "@/lib/api";
import type { HealthResponse } from "@/types/api";

type CardState =
  | { status: "loading" }
  | { status: "connected"; health: HealthResponse }
  | { status: "error"; message: string };

export function BackendStatusCard() {
  const [state, setState] = useState<CardState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    apiFetch<HealthResponse>("/api/health")
      .then((health) => {
        if (!cancelled) {
          setState({ status: "connected", health });
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        const message =
          error instanceof ApiError
            ? error.message
            : "Gagal memeriksa koneksi backend.";
        setState({ status: "error", message });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="w-full rounded-xl border border-border bg-surface p-5 text-sm shadow-warm">
      <h2 className="font-display text-sm font-semibold text-fg">
        Pemeriksaan dari browser
      </h2>
      <p className="mt-1 text-fg-muted">
        Menguji CORS dan pengiriman cookie ke API.
      </p>

      <div className="mt-4">
        {state.status === "loading" && (
          <p className="text-fg-secondary">Memeriksa koneksi...</p>
        )}

        {state.status === "connected" && (
          <p className="flex items-center gap-2 text-emerald-700">
            <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
            Backend terhubung (v{state.health.version})
          </p>
        )}

        {state.status === "error" && (
          <p className="flex items-center gap-2 text-red-700">
            <span className="size-2 rounded-full bg-red-500" aria-hidden />
            {state.message}
          </p>
        )}
      </div>
    </section>
  );
}
