
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

type Organization = {
  id: string;
  name: string;
};

export default function PartnerAccountForm() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadOrganizations() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("organizations")
        .select("id, name")
        .eq("active", true)
        .order("name");

      if (error) {
        setError(error.message);
      } else {
        setOrganizations(data || []);
      }

      setLoading(false);
    }

    loadOrganizations();
  }, []);

  async function createAccount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!organizationId || !email.trim() || password.length < 8) {
      setError("Select an organization and enter a valid email and password of at least 8 characters.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/admin/partners/create-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationId,
          email: email.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Unable to create partner account.");
      } else {
        setMessage(result.message || "Partner account created.");
        setEmail("");
        setPassword("");
        setOrganizationId("");
      }
    } catch {
      setError("Unable to connect to the server.");
    }

    setSaving(false);
  }

  return (
    <div className="mb-8 rounded-xl border border-white/10 bg-[#111111] p-6">
      <p className="text-xs tracking-[3px] text-purple-400">
        ACCOUNT MANAGEMENT
      </p>

      <h2 className="mt-3 text-lg font-semibold">
        Create partner login
      </h2>

      <p className="mt-1 text-xs text-gray-500">
        Create a private portal account for an existing team organization.
      </p>

      <form onSubmit={createAccount} className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="text-xs text-gray-400">
          ORGANIZATION
          <select
            required
            value={organizationId}
            onChange={(e) => setOrganizationId(e.target.value)}
            disabled={loading}
            className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
          >
            <option value="">
              {loading ? "Loading organizations..." : "Select organization"}
            </option>
            {organizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-gray-400">
          PARTNER EMAIL
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@example.com"
            className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
          />
        </label>

        <label className="text-xs text-gray-400">
          TEMPORARY PASSWORD
          <input
            required
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
          />
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving || loading || organizations.length === 0}
            className="w-full rounded-lg bg-purple-600 px-6 py-3 text-xs font-bold tracking-wider text-white hover:bg-purple-500 disabled:opacity-50"
          >
            {saving ? "CREATING ACCOUNT..." : "CREATE PARTNER LOGIN"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-4 text-sm text-red-400">{error}</p>
      )}

      {message && (
        <p className="mt-4 text-sm text-green-400">{message}</p>
      )}
    </div>
  );
}

