import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import CopyCode from "./copy-code";

export default async function PartnerDashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile?.role !== "partner") redirect("/dashboard");

  const { data: membership } = await supabase
    .from("partner_users")
    .select("organization_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership?.organization_id) {
    return <p className="text-gray-400">Your organization has not been assigned yet. Please contact Forged Wear.</p>;
  }

  const organizationId = membership.organization_id;

  const [
    { data: organization },
    { data: orderItems },
    { data: commissions },
    { data: payouts },
  ] = await Promise.all([
    supabase.from("organizations")
      .select("name, commission_rate, discount_code, store_url, logo_url")
      .eq("id", organizationId).maybeSingle(),

    supabase.from("order_items")
      .select("order_id, commission_basis")
      .eq("organization_id", organizationId),

    supabase.from("commissions")
      .select("order_id, commission_amount, status, payout_id")
      .eq("organization_id", organizationId),

    supabase.from("payouts")
      .select("amount, payment_method, payment_reference, status, paid_at, created_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
  ]);

  const orderIds = [...new Set(
    (orderItems || []).map((item) => item.order_id).filter(Boolean)
  )];

  const { data: orders } = orderIds.length
    ? await supabase.from("orders")
        .select("id, order_number, status, created_at")
        .in("id", orderIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  const totalSales = (orderItems || []).reduce(
    (sum, item) => sum + Number(item.commission_basis || 0), 0
  );

  const totalCommission = (commissions || []).reduce(
    (sum, item) => sum + Number(item.commission_amount || 0), 0
  );

  const eligibleCommission = (commissions || [])
    .filter((item) => item.status === "eligible" && !item.payout_id)
    .reduce((sum, item) => sum + Number(item.commission_amount || 0), 0);

  const pendingCommission = (commissions || [])
    .filter((item) => item.status === "pending")
    .reduce((sum, item) => sum + Number(item.commission_amount || 0), 0);

  const paidCommission = (commissions || [])
    .filter((item) => item.status === "paid")
    .reduce((sum, item) => sum + Number(item.commission_amount || 0), 0);

  const stats = [
    { label: "TOTAL ORDERS", value: String(orders?.length || 0) },
    { label: "PRODUCT SALES", value: `$${totalSales.toFixed(2)}` },
    { label: "TOTAL COMMISSION", value: `$${totalCommission.toFixed(2)}` },
    { label: "ELIGIBLE FOR PAYOUT", value: `$${eligibleCommission.toFixed(2)}` },
  ];

  return (
    <div className="space-y-10">
      <div>
          <div className="mb-5 flex items-center gap-4">
            {organization?.logo_url ? (
              <img
                src={organization.logo_url}
                alt={`${organization.name || "Partner"} logo`}
                className="h-16 w-16 rounded-xl border border-white/10 bg-[#111111] object-contain p-2"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-white/10 bg-[#111111] text-2xl font-bold text-purple-400">
                {(organization?.name || "F").charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-xs tracking-[3px] text-purple-400">PARTNER WORKSPACE</p>
              <h1 className="mt-2 text-3xl font-bold">{organization?.name || "Partner Dashboard"}</h1>
            </div>
          </div>
          <p className="mt-2 text-sm text-gray-500">
            Track your team store performance and commissions.
          </p>
        </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-white/10 bg-[#111111] p-5">
            <p className="text-[10px] tracking-[2px] text-gray-500">{stat.label}</p>
            <p className="mt-4 text-2xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs tracking-[2px] text-gray-500">COMMISSION RATE</p>
          <p className="mt-3 text-3xl font-bold">{Number(organization?.commission_rate || 0)}%</p>
          <p className="mt-2 text-xs text-gray-500">Your agreed partner commission.</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs tracking-[2px] text-gray-500">PENDING</p>
          <p className="mt-3 text-3xl font-bold">${pendingCommission.toFixed(2)}</p>
          <p className="mt-2 text-xs text-gray-500">Awaiting fulfillment and dispatch.</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs tracking-[2px] text-gray-500">ELIGIBLE</p>
          <p className="mt-3 text-3xl font-bold">${eligibleCommission.toFixed(2)}</p>
          <p className="mt-2 text-xs text-gray-500">Ready for Forged to pay out.</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111111] p-6">
          <p className="text-xs tracking-[2px] text-gray-500">PAID</p>
          <p className="mt-3 text-3xl font-bold">${paidCommission.toFixed(2)}</p>
          <p className="mt-2 text-xs text-gray-500">Commission already paid.</p>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111111] p-6">
        <h2 className="text-sm font-semibold tracking-wide">YOUR TEAM STORE</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs text-gray-500">Store URL</p>
            {organization?.store_url ? (
              <div className="mt-3 space-y-3">
                <p className="break-all text-sm text-purple-400">{organization.store_url}</p>
                <a
                  href={organization.store_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-lg bg-purple-600 px-5 py-3 text-sm font-semibold text-white hover:bg-purple-500"
                >
                  Visit Team Store
                </a>
              </div>
            ) : (
              <p className="mt-2 text-sm text-gray-500">Not assigned yet</p>
            )}
          </div>

          <div>
            <p className="text-xs text-gray-500">Supporter discount code</p>
            <p className="mt-2 text-lg font-bold">{organization?.discount_code || "Not assigned"}</p>
            {organization?.discount_code && (
              <CopyCode code={organization.discount_code} />
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111111] p-6">
        <h2 className="text-sm font-semibold tracking-wide">RECENT ORDERS</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-gray-500">
              <tr>
                <th className="pb-3">Order</th>
                <th className="pb-3">Product subtotal</th>
                <th className="pb-3">Order status</th>
                <th className="pb-3">Commission</th>
                <th className="pb-3">Commission status</th>
                <th className="pb-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(orders || []).map((order) => (
                <tr key={order.id}>
                  <td className="py-3">{order.order_number || "—"}</td>
                  <td className="py-3">
                    ${Number((orderItems || [])
                      .filter((item) => item.order_id === order.id)
                      .reduce((sum, item) => sum + Number(item.commission_basis || 0), 0)
                    ).toFixed(2)}
                  </td>
                  <td className="py-3 capitalize text-gray-400">{order.status || "—"}</td>
                  <td className="py-3">
                    ${Number((commissions || [])
                      .filter((item) => item.order_id === order.id)
                      .reduce((sum, item) => sum + Number(item.commission_amount || 0), 0)
                    ).toFixed(2)}
                  </td>
                  <td className="py-3 capitalize text-gray-400">
                    {(commissions || [])
                      .filter((item) => item.order_id === order.id)
                      .map((item) => item.status)
                      .join(", ") || "Pending"}
                  </td>
                  <td className="py-3 text-gray-500">{new Date(order.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {!orders?.length && (
                <tr><td colSpan={6} className="py-6 text-gray-500">No orders recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#111111] p-6">
        <h2 className="text-sm font-semibold tracking-wide">PAYOUT HISTORY</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-gray-500">
              <tr>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Method</th>
                <th className="pb-3">Reference</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(payouts || []).map((payout, index) => (
                <tr key={`${payout.payment_reference}-${index}`}>
                  <td className="py-3">${Number(payout.amount || 0).toFixed(2)}</td>
                  <td className="py-3">{payout.payment_method || "—"}</td>
                  <td className="py-3 text-gray-400">{payout.payment_reference || "—"}</td>
                  <td className="py-3 capitalize text-gray-400">{payout.status || "—"}</td>
                </tr>
              ))}
              {!payouts?.length && (
                <tr><td colSpan={4} className="py-6 text-gray-500">No payouts recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
