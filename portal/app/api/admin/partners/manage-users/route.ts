import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";

async function verifyAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in.", status: 401 };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { error: "Admin access required.", status: 403 };
  }

  return { error: null, status: 200 };
}

export async function GET() {
  try {
    const auth = await verifyAdmin();

    if (auth.error) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const admin = createAdminClient();

    const { data: users, error: usersError } =
      await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });

    if (usersError) throw usersError;

    const { data: memberships, error: membershipError } =
      await admin
        .from("partner_users")
        .select("user_id, organization_id");

    if (membershipError) throw membershipError;

    const { data: organizations, error: organizationError } =
      await admin
        .from("organizations")
        .select("id, name");

    if (organizationError) throw organizationError;

    const partners = memberships.map((membership) => {
      const account = users.users.find(
        (user) => user.id === membership.user_id
      );

      const organization = organizations.find(
        (org) => org.id === membership.organization_id
      );

      return {
        user_id: membership.user_id,
        email: account?.email || "Unknown email",
        created_at: account?.created_at || null,
      organization_name: organization?.name || "Unknown organization",
        active: !account?.banned_until ||
          new Date(account.banned_until).getTime() <= Date.now(),
      };
    }).filter((partner) => partner.email !== "Unknown email");

    return NextResponse.json({ partners });
  } catch (error) {
    console.error("Partner account list error:", error);

    return NextResponse.json(
      { error: "Could not load partner accounts." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await verifyAdmin();

    if (auth.error) {
      return NextResponse.json(
        { error: auth.error },
        { status: auth.status }
      );
    }

    const body = await request.json();
    const userId = String(body.user_id || "").trim();

    if (!userId || typeof body.active !== "boolean") {
      return NextResponse.json(
        { error: "A valid user ID and account status are required." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();

    if (profile?.role !== "partner") {
      return NextResponse.json(
        { error: "Partner account not found." },
        { status: 404 }
      );
    }

    const { data: membership } = await admin
      .from("partner_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!membership) {
      return NextResponse.json(
        { error: "Partner organization membership not found." },
        { status: 404 }
      );
    }

    const { error } = await admin.auth.admin.updateUserById(userId, {
      ban_duration: body.active ? "none" : "876000h",
    });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: body.active
        ? "Partner access reactivated."
        : "Partner access deactivated.",
    });
  } catch (error) {
    console.error("Partner account update error:", error);

    return NextResponse.json(
      { error: "Could not update partner account access." },
      { status: 500 }
    );
  }
}
