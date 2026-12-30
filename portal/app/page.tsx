
const partners = [
  { name: "CRIMSON BLADE", code: "CRB10", orders: 18, sales: "$1,080.00", commission: "$270.00" },
  { name: "MX TEAM", code: "MXTEAM10", orders: 12, sales: "$720.00", commission: "$180.00" },
  { name: "OLYMPUS", code: "OLYMPUS10", orders: 9, sales: "$540.00", commission: "$135.00" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#080808] text-white">
      <aside className="fixed left-0 top-0 hidden h-screen w-64 border-r border-white/10 bg-[#0d0d0d] p-7 lg:block">
        <div className="text-xl font-black tracking-tight">FORGED<span className="text-purple-500">.</span></div>
        <p className="mt-1 text-[10px] tracking-[3px] text-gray-500">PARTNER PORTAL</p>
        <div className="mt-14 space-y-3 text-sm">
          <div className="rounded-lg bg-purple-600/15 px-4 py-3 text-purple-300">▦　Overview</div>
          <div className="px-4 py-3 text-gray-400">▤　Sales & Orders</div>
          <div className="px-4 py-3 text-gray-400">％　Commissions</div>
          <div className="px-4 py-3 text-gray-400">↗　Payout History</div>
          <div className="px-4 py-3 text-gray-400">◇　Team Store</div>
        </div>
        <div className="absolute bottom-8 left-7 text-xs text-gray-500">
          FORGED WEAR<br />Partner access
        </div>
      </aside>

      <section className="mx-auto max-w-7xl px-5 py-8 lg:ml-64 lg:px-12">
        <header className="flex items-center justify-between border-b border-white/10 pb-7">
          <div>
            <p className="text-xs tracking-[3px] text-purple-400">PARTNER PORTAL</p>
            <h1 className="mt-2 text-2xl font-bold">Overview</h1>
          </div>
          <div className="rounded-lg border border-white/10 px-4 py-2 text-xs text-gray-300">
            PARTNER ACCOUNT　⌄
          </div>
        </header>

        <div className="mt-10">
          <p className="text-sm text-gray-400">PARTNER PERFORMANCE</p>
          <h2 className="mt-2 text-3xl font-bold">Welcome back.</h2>
          <p className="mt-2 text-sm text-gray-500">Your team store performance at a glance.</p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["TOTAL ORDERS", "39", "+ This period"],
            ["PRODUCT SALES", "$2,340", "Before shipping & tax"],
            ["COMMISSION RATE", "25%", "Agreed partner rate"],
            ["TOTAL COMMISSION", "$585", "Illustrative earnings"],
          ].map(([label, value, note]) => (
            <div key={label} className="rounded-xl border border-white/10 bg-[#111111] p-5">
              <p className="text-[10px] tracking-[2px] text-gray-500">{label}</p>
              <p className="mt-5 text-3xl font-bold">{value}</p>
              <p className="mt-2 text-xs text-gray-500">{note}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#111111] p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Commission overview</h3>
              <span className="text-xs text-gray-500">Example data</span>
            </div>
            <div className="mt-7 grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-gray-500">Pending</p>
                <p className="mt-2 text-xl font-bold">$120.00</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Eligible</p>
                <p className="mt-2 text-xl font-bold">$165.00</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Paid</p>
                <p className="mt-2 text-xl font-bold">$300.00</p>
              </div>
            </div>
            <div className="mt-8 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/2 rounded-full bg-purple-500" />
            </div>
            <p className="mt-3 text-xs text-gray-500">Illustrative commission breakdown</p>
          </div>

          <div className="rounded-xl border border-purple-500/30 bg-[#14101a] p-6">
            <p className="text-xs tracking-widest text-purple-300">PAYOUT SCHEDULE</p>
            <h3 className="mt-4 text-2xl font-bold">Every Monday</h3>
            <p className="mt-3 text-sm leading-6 text-gray-400">
              Eligible commissions are reviewed and processed by Forged Wear after orders have been fulfilled and dispatched.
            </p>
            <div className="mt-6 border-t border-white/10 pt-4 text-xs text-gray-400">
              Payouts are managed by Forged Wear.
            </div>
          </div>
        </div>

        <div className="mt-10 overflow-hidden rounded-xl border border-white/10 bg-[#111111]">
          <div className="flex items-center justify-between border-b border-white/10 p-5">
            <h3 className="font-semibold">Partner sales records</h3>
            <span className="text-xs text-gray-500">Sample records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[10px] tracking-widest text-gray-500">
                <tr className="border-b border-white/10">
                  <th className="p-5">ORGANIZATION</th>
                  <th className="p-5">CODE</th>
                  <th className="p-5">ORDERS</th>
                  <th className="p-5">SALES</th>
                  <th className="p-5">COMMISSION</th>
                </tr>
              </thead>
              <tbody>
                {partners.map((partner) => (
                  <tr key={partner.name} className="border-b border-white/5 text-gray-300">
                    <td className="whitespace-nowrap p-5 font-semibold">{partner.name}</td>
                    <td className="p-5 text-gray-400">{partner.code}</td>
                    <td className="p-5">{partner.orders}</td>
                    <td className="whitespace-nowrap p-5">{partner.sales}</td>
                    <td className="whitespace-nowrap p-5 text-purple-300">{partner.commission}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <footer className="mt-12 border-t border-white/10 py-6 text-center text-[10px] tracking-widest text-gray-600">
          FORGED WEAR © 2026 · PARTNER PORTAL
        </footer>
      </section>
    </main>
  );
}
