"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";

export default function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setLoading(false);
      alert("Unable to sign out. Please try again.");
      return;
    }

    window.location.href = "/login";
  }

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      className="mt-5 w-full rounded-lg border border-white/10 px-4 py-3 text-left text-sm text-gray-400 transition hover:border-purple-500/40 hover:bg-purple-500/10 hover:text-white disabled:opacity-50"
    >
      {loading ? "Signing out..." : "Sign Out"}
    </button>
  );
}
