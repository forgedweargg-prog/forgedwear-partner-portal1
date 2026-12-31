import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase-admin";


function sanitizePayload(input: Record<string, any>) {
  const lineItems = Array.isArray(input.line_items)
    ? input.line_items.map((item: any) => ({
        id: item.id,
        line_item_id: item.line_item_id,
      status: item.status,
        product_id: item.product_id,
        variant_id: item.variant_id,
        title: item.title,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        total_discount: item.total_discount,
        discount_allocations: item.discount_allocations,
      }))
    : [];

  const refundLineItems = Array.isArray(input.refund_line_items)
    ? input.refund_line_items.map((item: any) => ({
        id: item.id,
        line_item_id: item.line_item_id,
        quantity: item.quantity,
        subtotal: item.subtotal,
        total_tax: item.total_tax,
        line_item: item.line_item,
      }))
    : [];

  return {
    id: input.id,
    status: input.status,
    order_id: input.order_id,
    name: input.name,
    order_number: input.order_number,
    currency: input.currency,
    financial_status: input.financial_status,
    created_at: input.created_at,
    updated_at: input.updated_at,
    cancelled_at: input.cancelled_at,
    line_items: lineItems,
    refund_line_items: refundLineItems,
    
  };
}

export async function POST(request: NextRequest) {
  console.info("[Shopify webhook] Request received");
  try {
    const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
    const shopSetting = process.env.SHOPIFY_SHOP;

    if (!secret || !shopSetting) {
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-shopify-hmac-sha256");
    const shop = request.headers.get("x-shopify-shop-domain");
    const topic = request.headers.get("x-shopify-topic");
    const webhookId = request.headers.get("x-shopify-webhook-id");
    const orderId = request.headers.get("x-shopify-order-id");

    if (!signature || !shop || !topic || !webhookId) {
      return NextResponse.json(
        { error: "Missing Shopify webhook headers" },
        { status: 400 }
      );
    }

    if (
      shop.toLowerCase() !==
      (shopSetting + ".myshopify.com").toLowerCase()
    ) {
      return NextResponse.json(
        { error: "Unrecognized Shopify store" },
        { status: 401 }
      );
    }

    console.info("[Shopify webhook] Store validation passed");
const digest = createHmac("sha256", secret)
      .update(rawBody, "utf8")
      .digest();

    const suppliedDigest = Buffer.from(signature, "base64");

    if (
      suppliedDigest.length !== digest.length ||
      !timingSafeEqual(suppliedDigest, digest)
    ) {
      return NextResponse.json(
        { error: "Invalid Shopify signature" },
        { status: 401 }
      );
    }

    console.info("[Shopify webhook] Signature validation passed");
console.info("[Shopify webhook] JSON parsing started");
let parsed: Record<string, any>;

    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { error: "Invalid webhook JSON" },
        { status: 400 }
      );
    }

    console.info("[Shopify webhook] JSON parsing passed");
const payload = sanitizePayload(parsed);
console.info("[Shopify webhook] Payload sanitization passed");
    console.info("[Shopify webhook] Creating Supabase admin client");
const supabase = createAdminClient();
console.info("[Shopify webhook] Supabase admin client created");

    const { error: insertError } = await supabase
      .from("shopify_webhook_events")
      .insert({
        webhook_id: webhookId,
        topic,
        shopify_order_id: orderId || (
          parsed.id ? String(parsed.id) : null
        ),
        payload,
        status: "processing",
        attempts: 0,
      });

    console.info("[Shopify webhook] Supabase insert", {
  code: insertError?.code ?? "none",
  message: insertError?.message ?? "none"
});

if (insertError && insertError.code !== "23505") {
      return NextResponse.json(
        { error: "Could not record webhook" },
        { status: 500 }
      );
    }

    if (topic !== "orders/paid" && topic !== "refunds/create" && topic !== "fulfillments/create" && topic !== "fulfillments/update") {
      return NextResponse.json({ received: true });
    }

    const { data: event, error: eventError } = await supabase
      .from("shopify_webhook_events")
      .select("status")
      .eq("webhook_id", webhookId)
      .single();

    if (eventError || !event) {
      return NextResponse.json(
        { error: "Could not retrieve webhook event" },
        { status: 500 }
      );
    }

    if (event.status === "processed") {
      return NextResponse.json({
        received: true,
        duplicate: true,
        processed: true,
      });
    }

    const { error: processError } = await supabase.rpc(
      topic === "refunds/create"
      ? "process_shopify_refund"
      : topic.startsWith("fulfillments/")
      ? "process_shopify_fulfillment"
      : "process_shopify_paid_order",
      { p_webhook_id: webhookId }
    );

    if (processError) {
      await supabase
        .from("shopify_webhook_events")
        .update({
          status: "failed",
          attempts: 1,
          last_error: processError.message.slice(0, 1000),
          updated_at: new Date().toISOString(),
        })
        .eq("webhook_id", webhookId);

      return NextResponse.json(
        { error: "Order processing failed; retry required" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      received: true,
      processed: true,
    });
  } catch {
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
