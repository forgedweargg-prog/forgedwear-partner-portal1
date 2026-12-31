import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "You must be signed in." },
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
    const productId = String(body.shopify_product_id || "").trim();
    const variantId = String(body.shopify_variant_id || "").trim() || null;
    const organizationId = String(body.organization_id || "").trim();
    const commissionRate = Number(body.commission_rate);

    if (
      !productId ||
      !organizationId ||
      !Number.isFinite(commissionRate) ||
      commissionRate < 0 ||
      commissionRate > 100
    ) {
      return NextResponse.json(
        { error: "Enter valid product, organization, and commission details." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data: organization, error: orgError } = await admin
      .from("organizations")
      .select("id, active")
      .eq("id", organizationId)
      .maybeSingle();

    if (orgError || !organization || !organization.active) {
      return NextResponse.json(
        { error: "Active organization not found." },
        { status: 404 }
      );
    }

    let existingQuery = admin
      .from("shopify_product_attributions")
      .select("id")
      .eq("shopify_product_id", productId);

    existingQuery = variantId
      ? existingQuery.eq("shopify_variant_id", variantId)
      : existingQuery.is("shopify_variant_id", null);

    const { data: existing, error: lookupError } = await existingQuery.maybeSingle();

    if (lookupError) {
      return NextResponse.json(
        { error: lookupError.message },
        { status: 400 }
      );
    }

    const values = {
      shopify_product_id: productId,
      shopify_variant_id: variantId,
      organization_id: organizationId,
      commission_rate: commissionRate,
      active: true,
      updated_at: new Date().toISOString(),
    };

    const result = existing
      ? await admin
          .from("shopify_product_attributions")
          .update(values)
          .eq("id", existing.id)
          .select()
          .single()
      : await admin
          .from("shopify_product_attributions")
          .insert(values)
          .select()
          .single();

    if (result.error) {
      return NextResponse.json(
        { error: result.error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      attribution: result.data,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not save product mapping." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "You must be signed in." },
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

    const admin = createAdminClient();

    const { data: mappings, error } = await admin
      .from("shopify_product_attributions")
      .select(
        "id, shopify_product_id, shopify_variant_id, organization_id, commission_rate, active, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    const organizationIds = [
      ...new Set((mappings || []).map((item) => item.organization_id)),
    ];

    const { data: organizations, error: organizationError } =
      organizationIds.length > 0
        ? await admin
            .from("organizations")
            .select("id, name")
            .in("id", organizationIds)
        : { data: [], error: null };

    if (organizationError) {
      return NextResponse.json(
        { error: organizationError.message },
        { status: 400 }
      );
    }

    const results = (mappings || []).map((mapping) => ({
      ...mapping,
      organization_name:
        organizations?.find(
          (organization) => organization.id === mapping.organization_id
        )?.name || "Unknown organization",
    }));

    return NextResponse.json({ mappings: results });
  } catch (error) {
    console.error("Product mapping retrieval error:", error);

    return NextResponse.json(
      { error: "Could not load product mappings." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "You must be signed in." },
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
    const id = String(body.id || "").trim();

    if (!id) {
      return NextResponse.json(
        { error: "Mapping ID is required." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};

    if (typeof body.active === "boolean") {
      updates.active = body.active;
    }

    if (body.organization_id !== undefined) {
      updates.organization_id = String(body.organization_id).trim();
    }

    if (body.commission_rate !== undefined) {
      const rate = Number(body.commission_rate);

      if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
        return NextResponse.json(
          { error: "Enter a valid commission rate." },
          { status: 400 }
        );
      }

      updates.commission_rate = rate;
    }

    if (
      updates.active === undefined &&
      updates.organization_id === undefined &&
      updates.commission_rate === undefined
    ) {
      return NextResponse.json(
        { error: "No changes were provided." },
        { status: 400 }
      );
    }

    updates.updated_at = new Date().toISOString();

    const admin = createAdminClient();

    const { data, error } = await admin
      .from("shopify_product_attributions")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      attribution: data,
    });
  } catch (error) {
    console.error("Product mapping update error:", error);

    return NextResponse.json(
      { error: "Could not update product mapping." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("user_id", user.id).maybeSingle();
  if (profile?.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  try {
    const { id } = await request.json();
    const admin = createAdminClient();
    const { data: m, error } = await admin.from("shopify_product_attributions").select("*").eq("id", id).single();
    if (error || !m) return NextResponse.json({ error: "Mapping not found." }, { status: 404 });
    if (m.active) return NextResponse.json({ error: "Deactivate the mapping first." }, { status: 400 });

    let q = admin.from("order_items").select("id").eq("shopify_product_id", m.shopify_product_id).eq("organization_id", m.organization_id);
    if (m.shopify_variant_id) q = q.eq("shopify_variant_id", m.shopify_variant_id);
    const { data: used, error: checkError } = await q.limit(1);
    if (checkError) { console.error("Product mapping history check failed:", checkError); return NextResponse.json({ error: checkError.message }, { status: 500 }); }
    if (used?.length) return NextResponse.json({ error: "This mapping has order history and cannot be removed." }, { status: 409 });

    const { error: deleteError } = await admin.from("shopify_product_attributions").delete().eq("id", id);
    if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not remove mapping." }, { status: 500 });
  }
}
