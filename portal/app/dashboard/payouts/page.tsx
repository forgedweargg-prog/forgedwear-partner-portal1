import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import PayoutAction from "./payout-action";

export default async function PayoutsPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") redirect("/dashboard");

  const [orgResult, commissionResult, orderResult, payoutResult, adjustmentResult] =
    await Promise.all([
      supabase.from("organizations").select("id, name"),
      supabase.from("commissions")
        .select("organization_id, commission_amount, status, payout_id, order_id"),
      supabase.from("orders").select("id, fulfilled_at"),
      supabase.from("payouts").select("*").order("created_at", { ascending: false }),
        supabase.from("commission_adjustments").select("organization_id, adjustment_amount, applied_amount"),
    ]);

  const error = orgResult.error || commissionResult.error ||
    orderResult.error || payoutResult.error || adjustmentResult.error;

  if (error) {
    return <main className="text-white">Unable to load payout information: {error.message}</main>;
  }

  const organizations = orgResult.data || [];
  const commissions = commissionResult.data || [];
  const orders = orderResult.data || [];
  const payouts = payoutResult.data || [];
  const adjustments = adjustmentResult.data || [];
console.log("[Payouts Debug]", { adjustmentCount: adjustments.length, adjustmentError: adjustmentResult.error?.message });

  const fulfilledOrderIds = new Set(
    orders.filter(order => order.fulfilled_at).map(order => order.id)
  );

  const balances = organizations.map(org => {
    const eligible = commissions.filter(commission =>
      commission.organization_id === org.id &&
      commission.status === "eligible" &&
      !commission.payout_id &&
      commission.order_id &&
      fulfilledOrderIds.has(commission.order_id)
    );

    return {
      id: org.id,
      name: org.name,
      amount: Math.max(
        0,
        eligible.reduce(
          (total, commission) => total + Number(commission.commission_amount || 0), 0
        ) - adjustments
          .filter(adjustment => adjustment.organization_id === org.id)
          .reduce(
            (total, adjustment) => total + Math.max(
              0,
              Number(adjustment.adjustment_amount || 0) -
              Number(adjustment.applied_amount || 0)
            ),
            0
          )
      ),
      count: eligible.length,
    };
  });

  const totalEligible = balances.reduce((total, org) => total + org.amount, 0);
  const organizationNames = new Map(organizations.map(org => [org.id, org.name]));

  return (
    <main className="space-y-8 text-white">
      <div>
        <h1 className="text-2xl font-bold">Payouts</h1>
        <p className="mt-1 text-sm text-gray-400">
          Review eligible partner commissions and payment history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-sm text-gray-400">Total eligible commissions</p>
          <p className="mt-2 text-3xl font-bold">${totalEligible.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-sm text-gray-400">Partners with eligible balances</p>
          <p className="mt-2 text-3xl font-bold">
            {balances.filter(org => org.amount > 0).length}
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Eligible partner balances</h2>
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-gray-400">
              <tr>
                <th className="p-4">Organization</th>
                <th className="p-4">Eligible orders</th>
                <th className="p-4">Amount owed</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {balances.map(org => (
                <tr key={org.id} className="border-t border-white/10">
                  <td className="p-4 font-medium">{org.name}</td>
                  <td className="p-4">{org.count}</td>
                  <td className="p-4 font-semibold">${org.amount.toFixed(2)}</td>
                  <td className="p-4">
                    {org.amount > 0 ? (
                      <PayoutAction
                        organizationId={org.id}
                        organizationName={org.name}
                        amount={org.amount}
                      />
                    ) : (
                      <span className="text-gray-500">No balance</span>
                    )}
                  </td>
                </tr>
              ))}
              {balances.length === 0 && (
                <tr><td colSpan={4} className="p-8 text-center text-gray-400">
                  No partner organizations found.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-500">
          Only eligible commissions linked to fulfilled orders are included.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Payout history</h2>
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-gray-400">
              <tr>
                <th className="p-4">Organization</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Method</th>
                <th className="p-4">Reference</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map(payout => (
                <tr key={payout.id} className="border-t border-white/10">
                  <td className="p-4">
                    {organizationNames.get(payout.organization_id) || "—"}
                  </td>
                  <td className="p-4">${Number(payout.amount).toFixed(2)}</td>
                  <td className="p-4">{payout.payment_method || "—"}</td>
                  <td className="p-4">{payout.payment_reference || "—"}</td>
                  <td className="p-4 capitalize">{payout.status}</td>
                  <td className="p-4">
                    {payout.created_at ? new Date(payout.created_at).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
              {payouts.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-gray-400">
                  No payouts recorded yet.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
