"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      window.location.href = "/dashboard";
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-transparent px-5 text-white">
      <div className="w-full max-w-md">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-black tracking-tight">
            FORGED<span className="text-purple-500">.</span>
          </h1>
          <p className="mt-2 text-[10px] tracking-[4px] text-gray-500">
            PARTNER PORTAL
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111111] p-8">
  <div className="mb-6 flex justify-start">
    <img
      src="/forged-mark.png"
      alt="Forged Wear"
      className="h-10 w-10 object-contain"
    />
  </div>
          <p className="text-xs tracking-[3px] text-purple-400">
            PARTNER ACCESS
          </p>

          <h2 className="mt-3 text-2xl font-bold">Welcome back.</h2>

          <p className="mt-2 text-sm text-gray-500">
            Sign in to access your team store performance.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-xs text-gray-400">
                EMAIL ADDRESS
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-gray-400">
                PASSWORD
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm outline-none focus:border-purple-500"
              />
            </div>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-purple-600 py-3 text-sm font-bold tracking-wide transition hover:bg-purple-500 disabled:opacity-50"
            >
              {loading ? "SIGNING IN..." : "SIGN IN"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
