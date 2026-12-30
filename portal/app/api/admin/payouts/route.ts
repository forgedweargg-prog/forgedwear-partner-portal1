import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "You must be logged in." },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile?.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const { organization_id, payment_method, payment_reference } = body;

    if (!organization_id || !payment_method?.trim() || !payment_reference?.trim()) {
      return NextResponse.json(
        { error: "Complete all payout fields." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc("process_partner_payout", {
      p_organization_id: organization_id,
      p_payment_method: payment_method.trim(),
      p_payment_reference: payment_reference.trim(),
    });

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      payout_id: data,
      message: "Payout recorded successfully.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process payout." },
      { status: 500 }
    );
  }
}
