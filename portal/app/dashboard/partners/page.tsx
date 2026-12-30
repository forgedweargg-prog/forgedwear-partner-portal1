
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase-server";
import PartnersManager from "./partners-manager";
import PartnerAccountForm from "./partner-account-form";
import PartnerUsersManager from "./partner-users-manager";

async function PartnersContent() {
  await connection();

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

  return (
    <div>
      <PartnerAccountForm />
      <PartnersManager />
<PartnerUsersManager />
    </div>
  );
}

export default function PartnersPage() {
  return (
    <Suspense
      fallback={
        <p className="text-gray-400">Loading partners...</p>
      }
    >
      <PartnersContent />
    </Suspense>
  );
}

