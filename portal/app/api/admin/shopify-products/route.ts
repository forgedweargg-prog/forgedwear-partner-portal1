import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { getShopifyToken } from "@/lib/shopify";

const API_VERSION = "2026-10";

async function shopifyGraphQL(
  shop: string,
  token: string,
  query: string,
  variables: Record<string, unknown>
) {
  const response = await fetch(
    `https://${shop}.myshopify.com/admin/api/${API_VERSION}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": token,
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
    }
  );

  const result = await response.json();

  if (!response.ok || result.errors) {
    throw new Error("Shopify product lookup failed.");
  }

  return result.data;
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

    const shop = process.env.SHOPIFY_SHOP;

    if (!shop) {
      return NextResponse.json(
        { error: "Shopify store is not configured." },
        { status: 500 }
      );
    }

    const token = await getShopifyToken();

    const products: any[] = [];
    let productCursor: string | null = null;
    let hasMoreProducts = true;

    while (hasMoreProducts) {
      const data = await shopifyGraphQL(
        shop,
        token,
        `query($after: String) {
          products(first: 10, after: $after, sortKey: TITLE) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              id
              title
              status
              variants(first: 50) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                nodes {
                  id
                  title
                  sku
                }
              }
            }
          }
        }`,
        { after: productCursor }
      );

      const connection = data.products;

      for (const product of connection.nodes) {
        const variants = [...product.variants.nodes];
        let variantCursor = product.variants.pageInfo.endCursor;
        let hasMoreVariants = product.variants.pageInfo.hasNextPage;

        while (hasMoreVariants) {
          const variantData = await shopifyGraphQL(
            shop,
            token,
            `query($id: ID!, $after: String) {
              product(id: $id) {
                variants(first: 50, after: $after) {
                  pageInfo {
                    hasNextPage
                    endCursor
                  }
                  nodes {
                    id
                    title
                    sku
                  }
                }
              }
            }`,
            {
              id: product.id,
              after: variantCursor,
            }
          );

          const variantConnection = variantData.product.variants;
          variants.push(...variantConnection.nodes);
          variantCursor = variantConnection.pageInfo.endCursor;
          hasMoreVariants = variantConnection.pageInfo.hasNextPage;
        }

        products.push({
          id: product.id.split("/").pop(),
          title: product.title,
          status: product.status,
          variants: variants.map((variant: any) => ({
            id: variant.id.split("/").pop(),
            title: variant.title,
            sku: variant.sku,
          })),
        });
      }

      hasMoreProducts = connection.pageInfo.hasNextPage;
      productCursor = connection.pageInfo.endCursor;
    }

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Shopify product lookup error:", error);

    return NextResponse.json(
      { error: "Shopify product lookup failed." },
      { status: 502 }
    );
  }
}
