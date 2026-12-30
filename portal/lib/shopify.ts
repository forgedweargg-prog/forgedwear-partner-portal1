import "server-only";

let cachedToken = "";
let tokenExpiresAt = 0;

export async function getShopifyToken() {
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  const shop = process.env.SHOPIFY_SHOP;
  const clientId = process.env.SHOPIFY_CLIENT_ID;
  const clientSecret = process.env.SHOPIFY_CLIENT_SECRET;

  if (!shop || !clientId || !clientSecret) {
    throw new Error("Shopify credentials are missing.");
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(
    `https://${shop}.myshopify.com/admin/oauth/access_token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
    }
  );

  const responseText = await response.text();
  let data: any;

  try {
    data = JSON.parse(responseText);
  } catch {
    throw new Error(`Shopify returned HTTP ${response.status}: ${responseText.slice(0, 500)}`);
  }

  if (!response.ok || !data.access_token) {
    throw new Error(
      `Shopify authentication failed (${response.status}): ${String(data.error || data.error_description || "Unknown error")}`
    );
  }

  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + (data.expires_in - 300) * 1000;

  return cachedToken;
}


export async function registerShopifyWebhooks() {
  const shop = process.env.SHOPIFY_SHOP;
  const token = await getShopifyToken();

  if (!shop) throw new Error("SHOPIFY_SHOP is missing.");

  const base = `https://${shop}.myshopify.com/admin/api/2026-10/webhooks.json`;
  const topics = [
    "orders/paid",
    "refunds/create",
    "fulfillments/create",
    "fulfillments/update",
  ];

  const results = [];

  for (const topic of topics) {
    const response = await fetch(base, {
      method: "POST",
      headers: {
        "X-Shopify-Access-Token": token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        webhook: {
          topic,
          address: `https://${process.env.NEXT_PUBLIC_APP_URL}/api/shopify/webhooks`,
          format: "json",
        },
      }),
      cache: "no-store",
    });

    results.push({ topic, status: response.status, data: await response.json() });
  }

  return results;
}
