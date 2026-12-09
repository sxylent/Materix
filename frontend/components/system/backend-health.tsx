import { API_BASE_URL } from "@/lib/api";
import type { HealthResponse } from "@/types/api";

type HealthResult =
  | { ok: true; health: HealthResponse }
  | { ok: false; message: string };

async function loadHealth(): Promise<HealthResult> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`);

    if (!response.ok) {
      return {
        ok: false,
        message: `Backend merespons dengan status ${response.status}.`,
      };
    }

    return { ok: true, health: (await response.json()) as HealthResponse };
  } catch {
    return {
      ok: false,
      message:
        "Backend tidak dapat dijangkau. Jalankan server FastAPI di port 8000.",
    };
  }
}

export async function BackendHealth() {
  const result = await loadHealth();

  if (!result.ok) {
    return <p className="text-red-700">{result.message}</p>;
  }

  const { health } = result;

  return (
    <div className="space-y-1 text-fg-secondary">
      <p className="flex items-center gap-2 font-medium text-emerald-700">
        <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
        Backend terhubung
      </p>
      <p>
        Layanan: {health.service} · Versi: {health.version} · Database:{" "}
        {health.database}
      </p>
    </div>
  );
}
