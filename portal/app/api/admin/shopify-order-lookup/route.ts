import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { getShopifyToken } from "@/lib/shopify";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const orderId = request.nextUrl.searchParams.get("order_id") || "";

    if (!/^\d+$/.test(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const shop = process.env.SHOPIFY_SHOP;
    if (!shop) throw new Error("Shopify configuration missing");

    const token = await getShopifyToken();

    const scopeResponse = await fetch(
      `https://${shop}.myshopify.com/admin/oauth/access_scopes.json`,
      {
        headers: { "X-Shopify-Access-Token": token },
        cache: "no-store",
      }
    );

    const scopeData = await scopeResponse.json();

    if (!scopeResponse.ok) {
      return NextResponse.json(
        { error: "Could not verify installed app permissions", status: scopeResponse.status },
        { status: 502 }
      );
    }

    const query = `
      query GetOrder($id: ID!) {
        order(id: $id) {
          id
          name
          displayFinancialStatus
          createdAt
          updatedAt
          currencyCode
          lineItems(first: 100) {
            nodes {
              id
              title
              name
              quantity
              originalUnitPriceSet {
                shopMoney {
                  amount
                  currencyCode
                }
              }
              discountedUnitPriceSet {
                shopMoney {
                  amount
                  currencyCode
                }
              }
              totalDiscountSet {
                shopMoney {
                  amount
                  currencyCode
                }
              }
              discountAllocations {
                allocatedAmountSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
              }
              product {
                id
                title
              }
              variant {
                id
              }
            }
          }
        }
      }
    `;

    const response = await fetch(
      `https://${shop}.myshopify.com/admin/api/2026-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": token,
        },
        body: JSON.stringify({
          query,
          variables: {
            id: `gid://shopify/Order/${orderId}`,
          },
        }),
        cache: "no-store",
      }
    );

    const result = await response.json();

    if (!response.ok || result.errors) {
      return NextResponse.json(
        {
          error: "Shopify API error",
          status: response.status,
          details: result.errors?.map((e: { message: string }) => e.message) ?? "Request rejected",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      scopes: scopeData.access_scopes?.map((s: { handle: string }) => s.handle) ?? [],
      order: result.data?.order ?? null,
    });
  } catch {
    return NextResponse.json({ error: "Order lookup failed" }, { status: 500 });
  }
}
