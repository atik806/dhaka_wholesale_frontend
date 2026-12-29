"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { changeAdminPassword } from "@/src/lib/admin-api";
import { validateStrongPassword } from "@/src/lib/password";
import { AuthBanner } from "@/src/components/auth/AuthLanding";
import { Button } from "@/src/components/ui/Button";
import { PasswordInput } from "@/src/components/ui/PasswordInput";
import { PageTitle, Panel } from "@/src/components/admin/operations/shared";
import { useToast } from "@/src/providers/ToastProvider";

export default function AdminSecurityPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    const validationError = validateStrongPassword(newPassword);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (newPassword === currentPassword) {
      setError("The new password has to be a different one.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The two new passwords are not the same.");
      return;
    }

    setLoading(true);
    try {
      await changeAdminPassword(currentPassword, newPassword);
      addToast("Password updated. Sign in again with your new password.", "success");
      router.replace("/admin/login");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The password was not changed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageTitle title="Security" />
      <Panel title="Change your password" description="You are signed out afterwards, and sign in again with the new one.">
        <form onSubmit={handleSubmit} className="space-y-5">
          <PasswordInput label="Current password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required maxLength={100} autoComplete="current-password" />
          <PasswordInput label="New password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required minLength={8} maxLength={100} autoComplete="new-password" hint="8 or more characters, with a capital letter, a small letter, a number and a symbol." />
          <PasswordInput label="New password again" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} maxLength={100} autoComplete="new-password" />
          {error && <AuthBanner tone="error">{error}</AuthBanner>}
          <Button type="submit" loading={loading} disabled={loading}>{loading ? "Changing" : "Change password"}</Button>
        </form>
      </Panel>
    </div>
  );
}
