"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import Brand from "@/components/layout/Brand";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

const ADMIN_USER_ID = "9bb9ad84-710f-419e-a84c-f3b8ef78931b";

export default function AdminPage() {
  const supabase = useMemo(() => createClient(), []);
  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (data.user) {
        setUser({ id: data.user.id, email: data.user.email });
      }
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [supabase]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      if (!data.user) throw new Error("Sign-in succeeded but no user returned.");
      if (data.user.id !== ADMIN_USER_ID) {
        await supabase.auth.signOut();
        throw new Error("Access denied: this account is not authorized as admin.");
      }
      setUser({ id: data.user.id, email: data.user.email });
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Invalid login credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[var(--cream)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#ab254c] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (user && user.id === ADMIN_USER_ID) {
    return <AdminDashboard adminEmail={user.email} />;
  }

  if (user && user.id !== ADMIN_USER_ID) {
    return (
      <div className="min-h-screen bg-[var(--cream)] py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl bg-white border border-red-200 p-8 shadow-lg text-center space-y-4">
          <h1 className="text-2xl font-serif font-bold text-[#29212A]">
            Access Denied
          </h1>
          <p className="text-sm text-[#29212A]/75">
            Signed in as <strong>{user.email}</strong>, which is not authorized to access the admin panel.
          </p>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              setUser(null);
            }}
            className="px-6 py-2.5 rounded-full bg-[#ab254c] text-[#FFF9F2] text-xs font-bold uppercase tracking-wider"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--cream)] py-12 px-4 flex items-center justify-center">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md rounded-3xl bg-white border border-[#d0bdb7]/40 p-8 shadow-xl space-y-5"
      >
        <div className="flex flex-col items-center gap-6">
          <Brand />
          <h1 className="text-3xl font-serif font-semibold">Admin sign in</h1>
        </div>

        {authError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
            {authError}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="admin-email" className="block text-sm font-semibold text-[var(--ink)]">
            Email
          </label>
          <input
            id="admin-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#d0bdb7]/40 bg-[var(--paper)] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#ab254c]/25 focus:border-[#ab254c]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="admin-password" className="block text-sm font-semibold text-[var(--ink)]">
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#d0bdb7]/40 bg-[var(--paper)] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#ab254c]/25 focus:border-[#ab254c]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="button w-full"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
