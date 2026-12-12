import { Info, ShieldCheck, UserRound } from "lucide-react";

import { PasswordForm, ProfileForm } from "@/components/settings/account-forms";
import { BackendCheck } from "@/components/system/backend-check";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan"
        description="Kelola profil, keamanan akun, dan periksa koneksi layanan lokal."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="liquid-glass-panel">
          <CardHeader className="pb-2">
            <span className="liquid-glass-inset flex size-9 items-center justify-center rounded-lg text-brand">
              <UserRound className="size-4.5" aria-hidden />
            </span>
            <CardTitle className="pt-2">Profil</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm />
          </CardContent>
        </Card>

        <Card className="liquid-glass-panel">
          <CardHeader className="pb-2">
            <span className="liquid-glass-inset flex size-9 items-center justify-center rounded-lg text-brand">
              <ShieldCheck className="size-4.5" aria-hidden />
            </span>
            <CardTitle className="pt-2">Keamanan akun</CardTitle>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>

        <Card className="liquid-glass-panel">
          <CardHeader className="pb-2">
            <CardTitle>Status layanan</CardTitle>
            <p className="text-sm text-fg-muted">
              Periksa apakah API lokal dapat dijangkau dari browser.
            </p>
          </CardHeader>
          <CardContent>
            <BackendCheck />
          </CardContent>
        </Card>

        <Card className="liquid-glass-panel">
          <CardHeader className="pb-2">
            <CardTitle>Pemrosesan lokal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm leading-relaxed text-fg-muted">
              Ekstraksi teks, klasifikasi, dan pencarian berjalan di mesin ini.
              Tidak ada dokumen yang dikirim ke layanan AI berbayar.
            </p>
            <Badge variant="success">Tanpa API eksternal</Badge>
          </CardContent>
        </Card>
      </div>

      <Card className="liquid-glass-panel">
        <CardHeader className="pb-2">
          <span className="liquid-glass-inset flex size-9 items-center justify-center rounded-lg text-fg-secondary">
            <Info className="size-4.5" aria-hidden />
          </span>
          <CardTitle className="pt-2">Tentang Materix</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm text-fg-secondary sm:grid-cols-2">
          <p>Versi aplikasi: 0.1.0</p>
          <p>Penyimpanan: lokal (SQLite)</p>
          <p>Frontend: Next.js 16</p>
          <p>Backend: FastAPI</p>
        </CardContent>
      </Card>
    </div>
  );
}
