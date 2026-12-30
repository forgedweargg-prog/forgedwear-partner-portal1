import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import ProductMappingForm from "./product-mapping-form";
import SavedMappings from "./saved-mappings";

export default async function ProductMappingPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") redirect("/dashboard/partner");

  const { data: organizations, error } = await supabase
    .from("organizations")
    .select("id, name, commission_rate")
    .eq("active", true)
    .order("name");

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-[3px] text-purple-400">
          ADMINISTRATION
        </p>
        <h1 className="mt-2 text-3xl font-bold">Product Mapping</h1>
        <p className="mt-2 text-sm text-gray-400">
          Assign Shopify products to partner organizations and set their commission rates.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
          Could not load organizations: {error.message}
        </div>
      ) : (
        <>
            <ProductMappingForm organizations={organizations || []} />
            <SavedMappings />
          </>
      )}
    </div>
  );
}
