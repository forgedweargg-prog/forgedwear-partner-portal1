"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PayoutAction({
  organizationId,
  organizationName,
  amount,
}: {
  organizationId: string;
  organizationName: string;
  amount: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState("PayPal");
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function submitPayout() {
    if (!reference.trim()) {
      setMessage("Enter a payment reference first.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm that you have already sent $${amount.toFixed(2)} to ${organizationName}?`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: organizationId,
          payment_method: method,
          payment_reference: reference.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to record payout.");
      }

      setMessage("Payout recorded successfully.");
      setOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        onClick={() => setOpen(!open)}
        className="rounded-lg border border-purple-500/40 bg-purple-500/10 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-500/20"
      >
        {open ? "Cancel" : "Record payout"}
      </button>

      {open && (
        <div className="min-w-52 space-y-3 rounded-lg border border-white/10 bg-white/5 p-3">
          <p className="text-xs text-gray-300">
            Amount: <strong>${amount.toFixed(2)}</strong>
          </p>

          <label className="block text-xs text-gray-400">
            Payment method
            <select
              value={method}
              onChange={(event) => setMethod(event.target.value)}
              className="mt-1 w-full rounded-md border border-white/10 bg-[#111] p-2 text-white"
            >
              <option>PayPal</option>
              <option>Bank transfer</option>
              <option>Other</option>
            </select>
          </label>

          <label className="block text-xs text-gray-400">
            Payment reference
            <input
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="Transaction ID"
              className="mt-1 w-full rounded-md border border-white/10 bg-[#111] p-2 text-white"
            />
          </label>

          <button
            onClick={submitPayout}
            disabled={loading}
            className="w-full rounded-md bg-purple-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {loading ? "Recording..." : "Confirm payment sent"}
          </button>
        </div>
      )}

      {message && <p className="text-xs text-gray-300">{message}</p>}
    </div>
  );
}
