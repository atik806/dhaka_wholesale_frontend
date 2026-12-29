"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_BASE } from "@/src/lib/constants";
import { AuthBanner, AuthShell } from "@/src/components/auth/AuthLanding";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { PasswordInput } from "@/src/components/ui/PasswordInput";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/admin-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = json?.message || `Login failed (${res.status})`;
        setError(msg);
        return;
      }
      // The session arrives via the httpOnly dw_session cookie (M1) — the body
      // carries only the user. The role check still gates the admin panel.
      if (!json?.data?.user?.id) {
        setError("You do not have admin access");
        return;
      }
      const raw = new URLSearchParams(window.location.search).get("redirect") || "/admin";
      const redirect = raw.startsWith("/admin") ? raw : "/admin";
      router.push(redirect);
    } catch (err) {
      setError(err instanceof Error ? `Connection failed: ${err.message}` : "Cannot reach server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell staff title="Admin sign in" subtitle="Sign in to manage the store.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Input label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12!" />
        <div>
          <PasswordInput label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="h-12!" />
          <Link href="/forgot-password?admin=1" className="link-draw mt-2.5 block w-fit pb-0.5 text-sm font-semibold text-link">Forgot password?</Link>
        </div>
        {error && <AuthBanner tone="error">{error}</AuthBanner>}
        <Button type="submit" size="lg" fullWidth loading={loading} disabled={loading}>{loading ? "Signing in" : "Sign in"}</Button>
      </form>
    </AuthShell>
  );
}
