"use client";

import { useState, useEffect, useRef } from "react";
import { Sparkles, RefreshCw, ChevronDown, Check, X } from "lucide-react";
import { ClassificationDialog } from "@/components/classification/classification-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, classificationApi } from "@/lib/api";
import { FileIcon } from "@/components/files/file-icon";
import { cn } from "@/lib/utils";
import type { ClassificationResult } from "@/types/classification";

interface SmartOrganizerCollapsedProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function METHOD_LABELS(method: string) {
  const labels: Record<string, string> = {
    rule_based: "Rule-based",
    multinomial_nb: "Naive Bayes",
  };
  return labels[method] ?? method;
}

function formatSignalScore(score: number | null) {
  if (score === null || score === undefined) return "—";
  const pct = Math.round(score * 100);
  if (pct >= 80) return `Tinggi (${pct}%)`;
  if (pct >= 50) return `Sedang (${pct}%)`;
  return `Rendah (${pct}%)`;
}

export function SmartOrganizerCollapsed({
  open,
  onOpenChange,
}: SmartOrganizerCollapsedProps) {
  const [items, setItems] = useState<ClassificationResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialogState, setDialogState] = useState<ClassificationResult | null>(null);
  const [detailState, setDetailState] = useState<ClassificationResult | null>(null);
  const [organizerPage, setOrganizerPage] = useState(1);
  const organizerPageSize = 8;
  const hasLoadedRef = useRef(false);
  const autoRefreshFileIdsRef = useRef(new Set<number>());
  const autoRefreshAttemptsRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let pollTimeout: ReturnType<typeof setTimeout> | undefined;

    const loadPending = async () => {
      const showInitialLoading = !hasLoadedRef.current;

      try {
        if (showInitialLoading) setLoading(true);
        const data = await classificationApi.pending();
        if (!cancelled) {
          setItems(data.items);
          setError(null);

          for (const item of data.items) {
            autoRefreshFileIdsRef.current.delete(item.file_id);
          }
        }
      } catch (caught) {
        // Keep the existing list visible if a background poll fails.
        if (!cancelled && showInitialLoading) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "Tidak dapat memuat rekomendasi klasifikasi.",
          );
        }
      } finally {
        if (!cancelled) {
          if (showInitialLoading) {
            hasLoadedRef.current = true;
            setLoading(false);
          }
          if (autoRefreshFileIdsRef.current.size > 0) {
            autoRefreshAttemptsRef.current += 1;
            if (autoRefreshAttemptsRef.current >= 30) {
              autoRefreshFileIdsRef.current.clear();
              autoRefreshAttemptsRef.current = 0;
            }
          }
          pollTimeout = setTimeout(
            loadPending,
            autoRefreshFileIdsRef.current.size > 0 ? 2_000 : 30_000,
          );
        }
      }
    };

    void loadPending();

    // Listen for custom event to trigger immediate refresh
    const handleRefreshEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ fileIds?: number[] }>).detail;
      if (detail?.fileIds?.length) {
        for (const fileId of detail.fileIds) {
          autoRefreshFileIdsRef.current.add(fileId);
        }
        autoRefreshAttemptsRef.current = 0;
      }
      setRefreshKey((current) => current + 1);
    };

    window.addEventListener("materix:classification-refresh", handleRefreshEvent);

    return () => {
      cancelled = true;
      if (pollTimeout) clearTimeout(pollTimeout);
      window.removeEventListener("materix:classification-refresh", handleRefreshEvent);
    };
  }, [refreshKey]);

  function refresh() {
    setError(null);
    setRefreshKey((current) => current + 1);
  }

  const [pendingActions, setPendingActions] = useState<Set<number>>(new Set());

  async function handleReject(id: number) {
    if (pendingActions.has(id)) return;
    setPendingActions((prev) => new Set(prev).add(id));
    try {
      await classificationApi.reject(id);
      setActionError(null);
      // Optimistically remove from list
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (caught) {
      setActionError(
        caught instanceof ApiError
          ? caught.message
          : "Gagal menolak rekomendasi. Coba lagi.",
      );
    } finally {
      setPendingActions((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  const hasItems = items.length > 0;
  const organizerPageCount = Math.max(
    1,
    Math.ceil(items.length / organizerPageSize),
  );
  const currentOrganizerPage = Math.min(organizerPage, organizerPageCount);
  const visibleItems = items.slice(
    (currentOrganizerPage - 1) * organizerPageSize,
    currentOrganizerPage * organizerPageSize,
  );

  return (
    <div
      data-state={open ? "open" : "closed"}
      className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract liquid-glass-refract overflow-hidden rounded-2xl transition-[border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none"
    >
      {/* Header - always visible, clickable */}
      <button
        type="button"
        className="flex w-full items-center justify-between gap-4 rounded-2xl p-4 text-left transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coral-500/60"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        aria-controls="smart-organizer-content"
        aria-label={open ? "Tutup Smart Organizer" : "Buka Smart Organizer untuk melihat rekomendasi klasifikasi"}
      >
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex items-center justify-center rounded-xl bg-coral-100 text-coral-700 transition-[width,height] duration-300 ease-out motion-reduce:transition-none",
              {
                "size-10": !open,
                "size-11": open,
              },
            )}
            aria-hidden
          >
            <Sparkles className={cn("transition-transform duration-300 ease-out motion-reduce:transition-none", open && "rotate-12")} />
          </div>
          <div className="flex flex-col gap-1">
            <span
              className={cn(
                "font-semibold transition-[font-size,line-height,letter-spacing] duration-300 ease-out motion-reduce:transition-none",
                {
                  "text-fg text-base leading-6": !open,
                  "font-display text-2xl leading-8 tracking-tight text-fg": open,
                },
              )}
            >
              Smart Organizer
            </span>
            <span className="text-xs text-fg-muted">
              {items.length > 0
                ? `${items.length} rekomendasi menunggu`
                : "Saran klasifikasi untuk berkas Anda"}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!loading && items.length > 0 && (
            <span className="liquid-glass-inset hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full text-coral-700 text-xs font-medium">
              <span className="size-1.5 rounded-full bg-coral-500" aria-hidden />
              {items.length} menunggu
            </span>
          )}
          <ChevronDown
            className={cn(
              "size-5 text-fg-muted transition-transform duration-300 ease-out motion-reduce:transition-none",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </div>
      </button>

      {/* Collapsible Content */}
      <div
        id="smart-organizer-content"
        aria-hidden={!open}
        className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "px-4 pb-4 transition-opacity duration-200 ease-out motion-reduce:transition-none",
              open ? "opacity-100 delay-100" : "pointer-events-none opacity-0",
            )}
            inert={!open}
          >
            {/* Divider */}
            <div className="my-3 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

            {/* Content */}
            {actionError && (
              <div
                role="alert"
                className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {actionError}
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 animate-fade-in">
                <p>{error}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-3"
                  onClick={refresh}
                >
                  <RefreshCw className="size-3 mr-1" aria-hidden />
                  Coba lagi
                </Button>
              </div>
            )}

            {loading && !error && !hasItems && (
              <div className="space-y-3 animate-fade-in">
                <Skeleton className="h-48 w-full rounded-xl" />
                <Skeleton className="h-48 w-full rounded-xl" />
              </div>
            )}

            {!loading && !error && items.length > 0 && hasItems && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-fg-muted">
                    <span className="font-semibold text-fg">{items.length}</span>{" "}
                    rekomendasi menunggu tinjauan.
                  </p>
                  <Button variant="secondary" onClick={refresh} disabled={loading} className="text-xs">
                    <RefreshCw className="size-3 mr-1" aria-hidden />
                    Muat ulang
                  </Button>
                </div>
                {visibleItems.map((result) => {
                  return (
                    <article
                      key={result.id}
                      className="organizer-review-item rounded-xl p-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-coral-100 text-coral-700">
                          <FileIcon
                            extension={result.display_filename.split(".").pop() ?? ""}
                            className="size-5"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-fg">
                            {result.display_filename}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-fg-muted">
                            Nama asli: {result.original_filename}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                        <span className="rounded-full bg-coral-100 px-2 py-0.5 font-medium text-coral-800">
                          {result.suggested_course_name ?? "Pilih mata kuliah"}
                        </span>
                        <span className="rounded-full bg-white/65 px-2 py-0.5 text-fg-secondary">
                          {result.suggested_document_type ?? "Other"}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/60 pt-3">
                        <div className="flex items-center gap-2 text-xs text-fg-muted">
                          <span className="rounded-full bg-coral-100 px-2 py-0.5 font-medium text-coral-700">
                            {METHOD_LABELS(result.classification_method)}
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-fg">
                            {formatSignalScore(result.score)}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setDetailState(result)}
                            className="rounded-xl text-xs"
                          >
                            Rincian
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setDialogState(result)}
                            disabled={pendingActions.has(result.id)}
                            className="rounded-xl text-xs text-emerald-700"
                          >
                            <Check className="mr-1 size-3" aria-hidden />
                            Tinjau & terima
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="rounded-xl text-xs text-red-700"
                            onClick={() => handleReject(result.id)}
                            disabled={pendingActions.has(result.id)}
                          >
                            {pendingActions.has(result.id) ? <X className="mr-1 size-3 animate-spin" /> : <X className="mr-1 size-3" />}
                            Tolak
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
                {organizerPageCount > 1 && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={currentOrganizerPage === 1}
                      onClick={() => setOrganizerPage(currentOrganizerPage - 1)}
                    >
                      Sebelumnya
                    </Button>
                    <span className="text-xs text-fg-muted">
                      Halaman {currentOrganizerPage} dari {organizerPageCount}
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={currentOrganizerPage === organizerPageCount}
                      onClick={() => setOrganizerPage(currentOrganizerPage + 1)}
                    >
                      Berikutnya
                    </Button>
                  </div>
                )}
              </div>
            )}

            {!loading && !error && items.length === 0 && !hasItems && (
              <EmptyState
                icon={Sparkles}
                title="Belum ada rekomendasi"
                description="Berkas yang diekstrak akan muncul di sini setelah klasifikasi dijalankan."
                className="liquid-glass-empty-state liquid-glass-inset-hover py-8"
              />
            )}
          </div>
        </div>
      </div>
      {dialogState && (
        <ClassificationDialog
          result={dialogState}
          mode="accept"
          open
          onOpenChange={(isOpen) => {
            if (!isOpen) setDialogState(null);
          }}
          onSaved={() => {
            setDialogState(null);
            refresh();
          }}
        />
      )}
      <Dialog
        open={detailState !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDetailState(null);
        }}
      >
        <DialogContent className="liquid-glass-panel max-h-[85dvh] overflow-y-auto">
          {detailState && (() => {
            const explanation = detailState.explanation;
            const isExplanationObj = typeof explanation === "object" && explanation !== null;
            const keywords = isExplanationObj ? explanation.course?.matched_keywords ?? [] : [];
            const typeSignals = isExplanationObj ? explanation.document_type?.signals ?? [] : [];
            const topicCandidates = isExplanationObj ? explanation.topic_candidates ?? [] : [];
            const courseReason = isExplanationObj ? explanation.course?.reason ?? null : null;

            return (
              <>
                <DialogHeader>
                  <DialogTitle>Rincian rekomendasi</DialogTitle>
                  <DialogDescription className="break-all">
                    {detailState.display_filename}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid gap-3 rounded-xl bg-white/70 p-4 text-sm sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-fg-muted">Mata kuliah</p>
                      <p className="mt-1 font-medium text-fg">{detailState.suggested_course_name ?? "Pilih manual"}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-fg-muted">Topik</p>
                      <p className="mt-1 font-medium text-fg">{detailState.suggested_topic ?? "Belum terdeteksi"}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-fg-muted">Jenis dokumen</p>
                      <p className="mt-1 font-medium text-fg">{detailState.suggested_document_type ?? "Other"}</p>
                    </div>
                  </div>

                  {detailState.suggested_filename && detailState.suggested_filename !== detailState.display_filename && (
                    <div className="rounded-lg border border-coral-200 bg-coral-50/70 px-3 py-2">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-coral-800">Nama berkas yang disarankan</p>
                      <p className="mt-1 break-all text-sm font-semibold text-coral-900">{detailState.suggested_filename}</p>
                    </div>
                  )}

                  {courseReason && (
                    <p className="text-sm leading-relaxed text-fg-secondary">
                      {courseReason}
                    </p>
                  )}

                  {keywords.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-fg-muted">Kata yang memengaruhi klasifikasi</p>
                      <div className="flex flex-wrap gap-1.5">
                        {keywords.map((keyword) => (
                          <span key={keyword.keyword} className="rounded-full border border-border bg-white/75 px-2 py-1 text-xs text-fg-secondary">
                            {keyword.keyword}{keyword.count > 1 ? ` (x${keyword.count})` : ""}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {typeSignals.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-fg-muted">Sinyal jenis dokumen</p>
                      <div className="flex flex-wrap gap-1.5">
                        {typeSignals.map((signal) => (
                          <span key={signal} className="rounded-full bg-coral-100 px-2 py-1 text-xs text-coral-800">{signal}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {topicCandidates.length > 0 && (
                    <p className="text-sm text-fg-muted">Topik terdeteksi: {topicCandidates.join(", ")}</p>
                  )}
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
