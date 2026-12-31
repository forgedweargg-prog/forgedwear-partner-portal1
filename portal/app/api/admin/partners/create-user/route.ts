
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

export async function POST(request: Request) {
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
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const organizationId = String(body.organizationId || "");

    if (!email || !email.includes("@") || password.length < 8 || !organizationId) {
      return NextResponse.json(
        { error: "Enter a valid email, a password of at least 8 characters, and an organization." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data: organization, error: organizationError } = await admin
      .from("organizations")
      .select("id, name, active")
      .eq("id", organizationId)
      .eq("active", true)
      .maybeSingle();

    if (organizationError) {
  return NextResponse.json(
    { error: `Database error: ${organizationError.message}` },
    { status: 500 }
  );
}

if (!organization || !organization.active) {
  return NextResponse.json(
    { error: "Organization ID was not found or organization is inactive." },
    { status: 404 }
  );
}

    const { data: existingMembership } = await admin
      .from("partner_users")
      .select("user_id")
      .eq("organization_id", organizationId)
      .maybeSingle();

    if (existingMembership) {
      return NextResponse.json(
        { error: "This organization already has a partner login." },
        { status: 409 }
      );
    }

    const { data: created, error: createError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

    if (createError || !created.user) {
      return NextResponse.json(
        { error: createError?.message || "Unable to create account." },
        { status: 400 }
      );
    }

    const newUserId = created.user.id;

    const { error: profileError } = await admin
      .from("profiles")
      .insert({
        user_id: newUserId,
        role: "partner",
      });

    if (profileError) {
      await admin.auth.admin.deleteUser(newUserId);
      return NextResponse.json(
        { error: profileError.message },
        { status: 500 }
      );
    }

    const { error: membershipError } = await admin
      .from("partner_users")
      .insert({
        user_id: newUserId,
        organization_id: organizationId,
      });

    if (membershipError) {
      await admin.from("profiles").delete().eq("user_id", newUserId);
      await admin.auth.admin.deleteUser(newUserId);

      return NextResponse.json(
        { error: membershipError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Partner login created for ${organization.name}.`,
    });
  } catch {
    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}

