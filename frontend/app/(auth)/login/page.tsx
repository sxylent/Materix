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

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    try {
      await login(email, password);
      toast.success("Berhasil masuk.");
      router.replace("/dashboard");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat masuk. Coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="liquid-glass liquid-glass-tint liquid-glass-dashboard liquid-glass-light-refract rounded-2xl shadow-warm-lg">
      <CardHeader>
        <CardTitle className="font-display text-xl">Masuk</CardTitle>
        <CardDescription>
          Gunakan akun Materix untuk membuka ruang belajar Anda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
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
            <Label htmlFor="login-password">Kata sandi</Label>
            <Input
              id="login-password"
              className="liquid-glass-control"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Kata sandi"
            />
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Memproses..." : "Masuk"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-fg-muted">
          Belum punya akun?{" "}
          <Link href="/register" className="font-medium text-brand hover:text-brand-hover">
            Daftar
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
