"use client";

import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { useState } from "react";

import { ApiError, apiFetch } from "@/lib/api";
import type { HealthResponse } from "@/types/api";
import { Button } from "@/components/ui/button";

type CheckState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "online"; version: string; database: string }
  | { status: "offline"; message: string };

export function BackendCheck() {
  const [state, setState] = useState<CheckState>({ status: "idle" });

  async function check() {
    setState({ status: "checking" });

    try {
      const health = await apiFetch<HealthResponse>("/api/health");
      setState({
        status: "online",
        version: health.version,
        database: health.database,
      });
    } catch (error) {
      setState({
        status: "offline",
        message:
          error instanceof ApiError
            ? error.message
            : "Gagal memeriksa koneksi backend.",
      });
    }
  }

  return (
    <div className="space-y-3">
      <Button variant="secondary" onClick={check} disabled={state.status === "checking"}>
        <RefreshCw
          className={state.status === "checking" ? "size-4 animate-spin" : "size-4"}
          aria-hidden
        />
        {state.status === "checking" ? "Memeriksa..." : "Periksa koneksi backend"}
      </Button>

      {state.status === "online" && (
        <p className="flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 className="size-4" aria-hidden />
          Backend online · versi {state.version} · database {state.database}
        </p>
      )}

      {state.status === "offline" && (
        <p className="flex items-center gap-2 text-sm text-red-700">
          <XCircle className="size-4" aria-hidden />
          {state.message}
        </p>
      )}
    </div>
  );
}
