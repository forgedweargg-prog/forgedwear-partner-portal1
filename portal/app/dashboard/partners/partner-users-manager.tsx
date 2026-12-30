"use client";

import { useEffect, useState } from "react";

type PartnerAccount = {
  user_id: string;
  email: string;
  organization_name: string;
  created_at: string | null;
  active: boolean;
};

export default function PartnerUsersManager() {
  const [partners, setPartners] = useState<PartnerAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadPartners() {
    setError("");

    try {
      const response = await fetch(
        "/api/admin/partners/manage-users",
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not load partner accounts.");
      }

      setPartners(result.partners || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load partner accounts."
      );
    } finally {
      setLoading(false);
    }
  }

  async function updateAccess(partner: PartnerAccount) {
    const action = partner.active ? "deactivate" : "reactivate";

    if (!window.confirm(
      `Are you sure you want to ${action} ${partner.email}?`
    )) {
      return;
    }

    setSavingId(partner.user_id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "/api/admin/partners/manage-users",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: partner.user_id,
            active: !partner.active,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not update partner access.");
      }

      setMessage(result.message || "Partner access updated.");
      await loadPartners();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update partner access."
      );
    } finally {
      setSavingId("");
    }
  }

  useEffect(() => {
    void loadPartners();
  }, []);

  return (
    <section className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs tracking-[3px] text-purple-400">
            ACCOUNT ACCESS
          </p>
          <h2 className="mt-2 text-xl font-semibold text-white">
            Partner Accounts
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            View partner logins and manage dashboard access.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPartners}
          disabled={loading}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#111111] p-4">
          <p className="text-xs text-gray-500">Total Accounts</p>
          <p className="mt-2 text-2xl font-semibold text-white">{partners.length}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111111] p-4">
          <p className="text-xs text-gray-500">Active Accounts</p>
          <p className="mt-2 text-2xl font-semibold text-green-400">{partners.filter((partner) => partner.active).length}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#111111] p-4">
          <p className="text-xs text-gray-500">Deactivated Accounts</p>
          <p className="mt-2 text-2xl font-semibold text-gray-400">{partners.filter((partner) => !partner.active).length}</p>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {message && (
        <p className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300">
          {message}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">
          Loading partner accounts...
        </p>
      ) : partners.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#111111] p-4 text-sm text-gray-400">
          No partner accounts have been created yet.
        </p>
      ) : (
        <div className="space-y-3">
          {partners.map((partner) => (
            <div
              key={partner.user_id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111111] p-4"
            >
              <div>
                <p className="font-semibold text-white">
                  {partner.organization_name}
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  {partner.email}
</p>
<p className="mt-1 text-xs text-gray-500">
  Joined: {partner.created_at
    ? new Date(partner.created_at).toLocaleDateString()
    : "Unknown"}
                </p>
                <p className={`mt-2 text-xs ${
                  partner.active ? "text-green-400" : "text-gray-500"
                }`}>
                  {partner.active ? "Access Active" : "Access Deactivated"}
                </p>
              </div>

              <button
                type="button"
                disabled={savingId === partner.user_id}
                onClick={() => updateAccess(partner)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
              >
                {savingId === partner.user_id
                  ? "Updating..."
                  : partner.active
                    ? "Deactivate Access"
                    : "Reactivate Access"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
