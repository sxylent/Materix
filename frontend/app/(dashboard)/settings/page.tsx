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
        <Card>
          <CardHeader className="pb-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <UserRound className="size-4.5" aria-hidden />
            </span>
            <CardTitle className="pt-2">Profil</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileForm />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <span className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <ShieldCheck className="size-4.5" aria-hidden />
            </span>
            <CardTitle className="pt-2">Keamanan akun</CardTitle>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Status layanan</CardTitle>
            <p className="text-sm text-zinc-500">
              Periksa apakah API lokal dapat dijangkau dari browser.
            </p>
          </CardHeader>
          <CardContent>
            <BackendCheck />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Pemrosesan lokal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm leading-relaxed text-zinc-500">
              Ekstraksi teks, klasifikasi, ringkasan, dan flashcard berjalan di
              mesin ini. Tidak ada dokumen yang dikirim ke layanan AI berbayar.
            </p>
            <Badge variant="success">Tanpa API eksternal</Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600">
            <Info className="size-4.5" aria-hidden />
          </span>
          <CardTitle className="pt-2">Tentang CampusVault</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm text-zinc-600 sm:grid-cols-2">
          <p>Versi aplikasi: 0.1.0</p>
          <p>Penyimpanan: lokal (SQLite)</p>
          <p>Frontend: Next.js 16</p>
          <p>Backend: FastAPI</p>
        </CardContent>
      </Card>
    </div>
  );
}
