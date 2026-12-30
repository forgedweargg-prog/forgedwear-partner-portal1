import { createClient } from "@/lib/supabase-server";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: partners } = await supabase
    .from("organizations")
    .select("id");

  const { data: orders } = await supabase
    .from("orders")
    .select("product_subtotal, commission_basis, status, order_number, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: commissions } = await supabase
    .from("commissions")
    .select("commission_amount, status");

  const { data: payouts } = await supabase
    .from("payouts")
    .select("amount, status");

  const totalSales = (orders || []).reduce(
    (sum, order) => sum + Number(order.commission_basis || 0),
    0
  );

  const totalCommissions = (commissions || []).reduce(
    (sum, item) => sum + Number(item.commission_amount || 0),
    0
  );

  const pendingPayouts = (payouts || [])
    .filter((item) => item.status !== "paid")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const stats = [
    { label: "PARTNER ORGANIZATIONS", value: partners?.length || 0 },
    { label: "RECENT SALES VOLUME", value: `$${totalSales.toFixed(2)}` },
    { label: "COMMISSIONS GENERATED", value: `$${totalCommissions.toFixed(2)}` },
    { label: "UNPAID PAYOUTS", value: `$${pendingPayouts.toFixed(2)}` },
  ];

  return (
    <div>
      <div className="mb-10">
        <p className="text-xs tracking-[3px] text-purple-400">
          MANAGEMENT OVERVIEW
        </p>
        <h1 className="mt-3 text-3xl font-bold">Dashboard</h1>
        <p className="mt-2 text-sm text-gray-500">
          Monitor your Forged Wear partner network.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-white/10 bg-[#111111] p-5"
          >
            <p className="text-[10px] tracking-[2px] text-gray-500">
              {stat.label}
            </p>
            <p className="mt-4 text-2xl font-bold">{stat.value}</p>
            <div className="mt-4 h-1 w-10 rounded-full bg-purple-500" />
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-xl border border-white/10 bg-[#111111]">
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <div>
            <h2 className="font-semibold">Recent orders</h2>
            <p className="mt-1 text-xs text-gray-500">
              Latest orders recorded in the portal
            </p>
          </div>
          <a
            href="/dashboard/orders"
            className="text-xs text-purple-400 hover:text-purple-300"
          >
            VIEW ALL
          </a>
        </div>

        {!orders?.length ? (
          <p className="p-6 text-sm text-gray-500">
            No orders have been synced yet.
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {orders.map((order, index) => (
              <div
                key={`${order.order_number}-${index}`}
                className="flex flex-wrap items-center justify-between gap-3 p-5"
              >
                <div>
                  <p className="text-sm font-medium">
                    {order.order_number || "Order"}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {new Date(order.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">
                    ${Number(order.commission_basis || 0).toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {order.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
