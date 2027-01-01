import Link from "next/link";
import LogoutButton from "@/components/logout-button";
import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";

const adminNavigation = [
  { name: "Overview", href: "/dashboard" },
  { name: "Partners", href: "/dashboard/partners" },
  { name: "Orders", href: "/dashboard/orders" },
  { name: "Payouts", href: "/dashboard/payouts" },
  { name: "Product Mapping", href: "/dashboard/product-mapping" },
];

const partnerNavigation = [
  { name: "My Dashboard", href: "/dashboard/partner" },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  const isAdmin = profile?.role === "admin";
  const navigation = isAdmin ? adminNavigation : partnerNavigation;

  return (
    <div className="min-h-screen bg-transparent text-white md:flex">
      <aside className="w-full border-b border-white/10 bg-[#0d0d0d]/75 backdrop-blur-xl p-6 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="mb-10">
          <h1 className="text-2xl font-black tracking-tight">
            FORGED<span className="text-purple-500">.</span>
          </h1>
          <p className="mt-1 text-[10px] tracking-[3px] text-gray-500">
            PARTNER PORTAL
          </p>
        </div>

        <p className="mb-3 text-[10px] font-semibold tracking-[3px] text-gray-600">
          {isAdmin ? "ADMINISTRATION" : "PARTNER AREA"}
        </p>

        <nav className="flex gap-2 overflow-x-auto md:flex-col">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-lg px-4 py-3 text-sm text-gray-400 transition hover:bg-purple-500/10 hover:text-white"
            >
              {item.name}
            </Link>
          ))}
        </nav>
<LogoutButton />

        <div className="mt-10 border-t border-white/10 pt-5">
          <img src="/forged-mark.png" alt="Forged Wear" className="mb-3 h-10 w-10 object-contain" />
          <p className="text-xs text-gray-500">FORGED WEAR</p>
          <p className="mt-1 text-[10px] text-gray-700">
            PARTNER MANAGEMENT SYSTEM
          </p>
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between border-b border-white/10 px-6 md:px-10">
          <p className="text-xs font-semibold tracking-[2px] text-gray-400">
            {isAdmin ? "ADMIN WORKSPACE" : "PARTNER WORKSPACE"}
          </p>
          <span className="rounded-full border border-purple-500/30 px-3 py-1 text-[10px] tracking-wider text-purple-400">
            {isAdmin ? "ADMIN" : "PARTNER"}
          </span>
        </header>

        <main className="p-6 md:p-10">{children}</main>
      </section>
    </div>
  );
}
