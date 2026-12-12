"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Konfirmasi kata sandi tidak sama.");
      return;
    }
    if (password.length < 8) {
      toast.error("Kata sandi minimal 8 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      await register(name, email, password);
      toast.success("Akun berhasil dibuat.");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat mendaftar. Coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract rounded-2xl shadow-warm-lg">
      <CardHeader>
        <CardTitle className="font-display text-xl">Daftar</CardTitle>
        <CardDescription>
          Buat akun lokal untuk mulai menyimpan berkas akademik.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="register-name">Nama</Label>
            <Input
              id="register-name"
              className="liquid-glass-control"
              autoComplete="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama lengkap"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email">Email</Label>
            <Input
              id="register-email"
              className="liquid-glass-control"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@kampus.ac.id"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-password">Kata sandi</Label>
            <Input
              id="register-password"
              className="liquid-glass-control"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Minimal 8 karakter"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-confirm">Ulangi kata sandi</Label>
            <Input
              id="register-confirm"
              className="liquid-glass-control"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Ulangi kata sandi"
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Memproses..." : "Daftar"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-fg-muted">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-brand hover:text-brand-hover">
            Masuk
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
