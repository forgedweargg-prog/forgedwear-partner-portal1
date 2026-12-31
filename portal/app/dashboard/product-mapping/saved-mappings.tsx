"use client";

import { useEffect, useState } from "react";

type Mapping = {
  id: string;
  shopify_product_id: string;
  shopify_variant_id: string | null;
  organization_id: string;
  organization_name: string;
  commission_rate: number;
  active: boolean;
};

export default function SavedMappings() {
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [rates, setRates] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState("");

  async function loadMappings() {
    setRefreshing(true);
    setError("");

    try {
      const response = await fetch("/api/admin/product-mapping", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not load mappings.");
      }

      setMappings(result.mappings || []);
      setRates(
        Object.fromEntries(
          (result.mappings || []).map((mapping: Mapping) => [
            mapping.id,
            Number(mapping.commission_rate).toString(),
          ])
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load mappings."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function updateMapping(id: string, updates: Record<string, unknown>) {
    setSavingId(id);
    setError("");

    try {
      const response = await fetch("/api/admin/product-mapping", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not update mapping.");
      }

      await loadMappings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update mapping."
      );
    } finally {
      setSavingId("");
    }
  }


async function removeMapping(id: string) {
  if (!window.confirm("Permanently remove this unused mapping?")) return;
  setSavingId(id);
  setError("");
  try {
    const response = await fetch("/api/admin/product-mapping", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not remove mapping.");
    await loadMappings();
  } catch (err) {
    setError(err instanceof Error ? err.message : "Could not remove mapping.");
  } finally {
    setSavingId("");
  }
}

useEffect(() => {
    void loadMappings();
  }, []);

  return (
    <section className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Saved Product Mappings
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Manage which organization receives commission for each product.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMappings}
          disabled={refreshing}
          className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Loading saved mappings...</p>
      ) : mappings.length === 0 ? (
        <p className="rounded-lg border border-white/10 p-4 text-sm text-gray-400">
          No product mappings have been saved yet.
        </p>
      ) : (
        <div className="space-y-3">
          {mappings.filter((mapping) => mapping.active).map((mapping) => (
            <div
              key={mapping.id}
              className="rounded-xl border border-white/10 bg-[#111111] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">
                    {mapping.organization_name}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Shopify Product ID: {mapping.shopify_product_id}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {mapping.shopify_variant_id
                      ? `Variant ID: ${mapping.shopify_variant_id}`
                      : "All product variants"}
                  </p>
                  <p
                    className={`mt-2 text-xs ${
                      mapping.active ? "text-green-400" : "text-gray-500"
                    }`}
                  >
                    {mapping.active ? "Active" : "Inactive"}
                  </p>
                </div>

                <div className="w-full max-w-xs">
                  <label className="mb-1 block text-xs text-gray-400">
                    Commission rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={rates[mapping.id] ?? ""}
                    onChange={(event) =>
                      setRates((current) => ({
                        ...current,
                        [mapping.id]: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-white/10 bg-black px-3 py-2 text-white"
                  />

                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={savingId === mapping.id}
                      onClick={() =>
                        updateMapping(mapping.id, {
                          commission_rate: Number(rates[mapping.id]),
                        })
                      }
                      className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-black disabled:opacity-50"
                    >
                      {savingId === mapping.id ? "Saving..." : "Save Rate"}
                    </button>

                    <button
                      type="button"
                      disabled={savingId === mapping.id}
                      onClick={() =>
                        updateMapping(mapping.id, {
                          active: !mapping.active,
                        })
                      }
                      className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
                    >
                      {mapping.active ? "Deactivate" : "Reactivate"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

<details className="rounded-xl border border-white/10 bg-[#111111] p-4">
  <summary className="cursor-pointer text-sm font-semibold text-gray-300">
    Deactivated Mappings ({mappings.filter((mapping) => !mapping.active).length})
  </summary>
  <div className="mt-4 space-y-3">
    {mappings.filter((mapping) => !mapping.active).map((mapping) => (
      <div key={mapping.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 p-3">
        <div>
          <p className="text-sm font-semibold text-white">{mapping.organization_name}</p>
          <p className="text-xs text-gray-500">Shopify Product ID: {mapping.shopify_product_id}</p>
        </div>
        <button
          type="button"
          disabled={savingId === mapping.id}
          onClick={() => updateMapping(mapping.id, { active: true })}
          className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-50"
        >
          Reactivate
        </button>
<button
  type="button"
  disabled={savingId === mapping.id}
  onClick={() => removeMapping(mapping.id)}
  className="rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
>
  {savingId === mapping.id ? "Removing..." : "Remove"}
</button>
      </div>
    ))}
  </div>
</details>

</section>
  );
}
