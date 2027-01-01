"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

type Partner = {
  id: string;
  name: string;
  commission_rate: number;
  discount_code: string | null;
  store_url: string | null;
  logo_url: string | null;
  active: boolean;
};

export default function PartnersManager() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [name, setName] = useState("");
  const [rate, setRate] = useState("20");
  const [code, setCode] = useState("");
  const [url, setUrl] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRate, setEditRate] = useState("20");
  const [editCode, setEditCode] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const supabase = createClient();

  async function loadPartners() {
    setLoading(true);
    const { data, error } = await supabase
      .from("organizations")
      .select("id, name, commission_rate, discount_code, store_url, logo_url, active")
      .order("created_at", { ascending: false });

    if (error) setError(error.message);
    else setPartners((data || []) as Partner[]);

    setLoading(false);
  }

  useEffect(() => {
    loadPartners();
  }, []);

  async function addPartner(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const commission = Number(rate);

    if (!name.trim() || !Number.isFinite(commission) || commission < 0 || commission > 100) {
      setError("Enter an organization name and a commission between 0 and 100.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("organizations").insert({
      name: name.trim(),
      commission_rate: commission,
      discount_code: code.trim() || null,
      store_url: url.trim() || null,
      active: true,
    });

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setName("");
    setRate("20");
    setCode("");
    setUrl("");
    setSuccess("Partner organization added.");
    await loadPartners();
  }

  function startEdit(partner: Partner) {
    setEditingId(partner.id);
    setEditName(partner.name);
    setEditRate(String(partner.commission_rate));
    setEditCode(partner.discount_code || "");
    setEditUrl(partner.store_url || "");
    setEditLogoUrl(partner.logo_url || "");
    setError("");
    setSuccess("");
  }

  async function uploadPartnerLogo(file: File) {
    if (!editingId) return;

    setError("");
    setUploadingLogo(true);

    const extension = file.name.split(".").pop()?.toLowerCase() || "png";
    const filePath = `${editingId}/${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("partner-logos")
      .upload(filePath, file, { upsert: false });

    setUploadingLogo(false);

    if (uploadError) {
      setError(uploadError.message);
      return;
    }

    const { data } = supabase.storage
      .from("partner-logos")
      .getPublicUrl(filePath);

    setEditLogoUrl(data.publicUrl);
    setSuccess("Logo uploaded. Save changes to apply it.");
  }

  async function saveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const commission = Number(editRate);

    if (!editingId || !editName.trim() || !Number.isFinite(commission) || commission < 0 || commission > 100) {
      setError("Enter an organization name and a commission between 0 and 100.");
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from("organizations")
      .update({
        name: editName.trim(),
        commission_rate: commission,
        discount_code: editCode.trim() || null,
        store_url: editUrl.trim() || null,
        logo_url: editLogoUrl.trim() || null,
      })
      .eq("id", editingId);

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setEditingId(null);
    setSuccess("Partner details updated.");
    await loadPartners();
  }

  async function togglePartner(partner: Partner) {
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("organizations")
      .update({ active: !partner.active })
      .eq("id", partner.id);

    if (error) {
      setError(error.message);
      return;
    }

    setSuccess(`${partner.name} updated.`);
    await loadPartners();
  }

  return (
    <div>
      <div className="mb-8">
        <p className="text-xs tracking-[3px] text-purple-400">ORGANIZATION MANAGEMENT</p>
        <h1 className="mt-3 text-3xl font-bold">Partners</h1>
        <p className="mt-2 text-sm text-gray-500">
          Manage team organizations, commission rates and store details.
        </p>
      </div>

      <div className="mb-8 rounded-xl border border-white/10 bg-[#111111] p-6">
        <h2 className="text-lg font-semibold">Add partner organization</h2>
        <p className="mt-1 text-xs text-gray-500">
          Create the organization record before setting up its login.
        </p>

        <form onSubmit={addPartner} className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="text-xs text-gray-400">
            ORGANIZATION NAME
            <input required value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Team name"
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500" />
          </label>

          <label className="text-xs text-gray-400">
            COMMISSION RATE (%)
            <input required type="number" min="0" max="100" step="0.01"
              value={rate} onChange={(e) => setRate(e.target.value)}
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500" />
          </label>

          <label className="text-xs text-gray-400">
            SUPPORTER DISCOUNT CODE
            <input value={code} onChange={(e) => setCode(e.target.value)}
              placeholder="TEAM10"
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500" />
          </label>

          <label className="text-xs text-gray-400">
            TEAM STORE URL
            <input type="url" value={url} onChange={(e) => setUrl(e.target.value)}
              placeholder="https://forgedwear.net/..."
              className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500" />
          </label>

          <div className="md:col-span-2">
            <button disabled={saving}
              className="rounded-lg bg-purple-600 px-6 py-3 text-xs font-bold tracking-wider text-white hover:bg-purple-500 disabled:opacity-50">
              {saving ? "SAVING..." : "ADD ORGANIZATION"}
            </button>
          </div>
        </form>
      </div>

      {editingId && (
        <div className="mb-8 rounded-xl border border-purple-500/30 bg-[#111111] p-6">
          <h2 className="text-lg font-semibold">Edit partner organization</h2>
          <p className="mt-1 text-xs text-gray-500">
            Update the organization's store and commission details.
          </p>

          <form onSubmit={saveEdit} className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="text-xs text-gray-400">
              ORGANIZATION NAME
              <input required value={editName} onChange={(e) => setEditName(e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500" />
            </label>

            <label className="text-xs text-gray-400">
              COMMISSION RATE (%)
              <input required type="number" min="0" max="100" step="0.01"
                value={editRate} onChange={(e) => setEditRate(e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500" />
            </label>

            <label className="text-xs text-gray-400">
              SUPPORTER DISCOUNT CODE
              <input value={editCode} onChange={(e) => setEditCode(e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500" />
            </label>

            <label className="text-xs text-gray-400">
              TEAM STORE URL
              <input type="url" value={editUrl} onChange={(e) => setEditUrl(e.target.value)}
                placeholder="https://forgedwear.net/..."
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#080808] px-4 py-3 text-sm text-white outline-none focus:border-purple-500" />
            </label>

            <label className="text-xs text-gray-400 md:col-span-2">
            PARTNER ORGANIZATION LOGO
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              disabled={uploadingLogo}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadPartnerLogo(file);
                e.currentTarget.value = "";
              }}
              className="mt-2 block w-full text-sm text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-purple-600 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-purple-500"
            />
            <span className="mt-1 block text-gray-500">
              {uploadingLogo ? "UPLOADING LOGO..." : editLogoUrl ? "A logo is uploaded for this organization." : "Choose a PNG, JPG, WEBP, or SVG logo."}
            </span>
          </label>

          <div className="flex gap-3 md:col-span-2">
              <button disabled={saving}
                className="rounded-lg bg-purple-600 px-6 py-3 text-xs font-bold tracking-wider text-white hover:bg-purple-500 disabled:opacity-50">
                {saving ? "SAVING..." : "SAVE CHANGES"}
              </button>
              <button type="button" onClick={() => setEditingId(null)}
                className="rounded-lg border border-white/10 px-6 py-3 text-xs text-gray-300 hover:text-white">
                CANCEL
              </button>
            </div>
          </form>
        </div>
      )}

      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}
      {success && <p className="mb-4 text-sm text-green-400">{success}</p>}

      <div className="rounded-xl border border-white/10 bg-[#111111]">
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <h2 className="font-semibold">Registered organizations</h2>
          <span className="text-xs text-gray-500">{partners.length} partners</span>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading organizations...</p>
        ) : partners.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">No organizations added yet.</p>
        ) : (
          <div className="divide-y divide-white/10">
            {partners.map((partner) => (
              <div key={partner.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-semibold">{partner.name}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {partner.commission_rate}% commission
                    {partner.discount_code ? ` · Code: ${partner.discount_code}` : ""}
                  </p>
                  {partner.store_url && (
                    <a href={partner.store_url} target="_blank" rel="noreferrer"
                      className="mt-2 inline-block text-xs text-purple-400 hover:text-purple-300">
                      Open team store
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className={`text-[10px] tracking-wider ${partner.active ? "text-green-400" : "text-gray-500"}`}>
                    {partner.active ? "ACTIVE" : "INACTIVE"}
                  </span>
                  <button onClick={() => startEdit(partner)}
                    className="rounded-lg border border-purple-500/30 px-3 py-2 text-xs text-purple-400 hover:bg-purple-500/10">
                    EDIT
                  </button>
                  <button onClick={() => togglePartner(partner)}
                    className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:border-purple-500 hover:text-white">
                    {partner.active ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
