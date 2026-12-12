"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, apiFetch } from "@/lib/api";
import type { AuthUser } from "@/types/auth";

export function ProfileForm() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    try {
      const profile = await apiFetch<AuthUser>("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      updateUser(profile);
      toast.success("Profil diperbarui.");
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Tidak dapat memperbarui profil.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="profile-name">Nama</Label>
        <Input
          id="profile-name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="liquid-glass-control"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-email">Email</Label>
        <Input
          id="profile-email"
          value={user?.email ?? ""}
          readOnly
          disabled
          className="liquid-glass-control"
        />
        <p className="text-xs text-fg-muted">Email tidak dapat diubah pada versi ini.</p>
      </div>

      <Button type="submit" disabled={submitting || name.trim() === user?.name}>
        {submitting ? "Menyimpan..." : "Simpan profil"}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi kata sandi baru tidak sama.");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("Kata sandi baru minimal 8 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<void>("/api/auth/password", {
        method: "POST",
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword,
        }),
      });
      toast.success("Kata sandi diperbarui.");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Tidak dapat mengubah kata sandi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="old-password">Kata sandi lama</Label>
        <Input
          id="old-password"
          type="password"
          autoComplete="current-password"
          required
          value={oldPassword}
          onChange={(event) => setOldPassword(event.target.value)}
          className="liquid-glass-control"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="new-password">Kata sandi baru</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="liquid-glass-control"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirm-password">Ulangi kata sandi baru</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="liquid-glass-control"
          />
        </div>
      </div>

      <Button type="submit" variant="secondary" disabled={submitting}>
        {submitting ? "Menyimpan..." : "Ubah kata sandi"}
      </Button>
    </form>
  );
}
