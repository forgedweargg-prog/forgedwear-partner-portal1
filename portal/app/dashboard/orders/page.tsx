import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";

export default async function OrdersPage() {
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

  if (profile?.role !== "admin") redirect("/dashboard");

  const { data: orders, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <main className="space-y-6 text-white">
      <div>
        <h1 className="text-2xl font-bold">Orders</h1>
        <p className="mt-1 text-sm text-gray-400">
          Monitor partner orders and commission eligibility.
        </p>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-900 bg-red-950/30 p-4 text-red-300">
          Unable to load orders: {error.message}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-gray-400">
              <tr>
                <th className="p-4">Order</th>
                <th className="p-4">Subtotal</th>
                <th className="p-4">Commission basis</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {!orders || orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    No orders recorded yet. Shopify integration will populate
                    this section later.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="border-t border-white/10">
                    <td className="p-4">{order.order_number || "—"}</td>
                    <td className="p-4">
                      ${Number(order.product_subtotal || 0).toFixed(2)}
                    </td>
                    <td className="p-4">
                      ${Number(order.commission_basis || 0).toFixed(2)}
                    </td>
                    <td className="p-4 capitalize">{order.status}</td>
                    <td className="p-4">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
