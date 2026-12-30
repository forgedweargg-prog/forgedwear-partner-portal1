import "server-only";

type ShopifyLineItem = {
  id: number | string;
  product_id?: number | string | null;
  variant_id?: number | string | null;
  title?: string;
  name?: string;
  quantity: number;
  price: string | number;
  total_discount?: string | number;
  discount_allocations?: Array<{
    amount: string | number;
  }>;
};

type ShopifyOrder = {
  id: number | string;
  name?: string;
  order_number?: number | string;
  currency?: string;
  financial_status?: string;
  created_at?: string;
  updated_at?: string;
  cancelled_at?: string | null;
  line_items?: ShopifyLineItem[];
};

function amount(value: string | number | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function normalizeShopifyOrder(order: ShopifyOrder) {
  if (!order.id) {
    throw new Error("Shopify order ID is missing.");
  }

  if (!Array.isArray(order.line_items)) {
    throw new Error("Shopify order line items are missing.");
  }

  const items = order.line_items.map((item) => {
    const quantity = Number(item.quantity);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Shopify order contains an invalid quantity.");
    }

    const unitPrice = amount(item.price);
    const originalSubtotal = unitPrice * quantity;

    const discountAmount = Array.isArray(item.discount_allocations)
      ? item.discount_allocations.reduce(
          (sum, allocation) => sum + amount(allocation.amount),
          0
        )
      : amount(item.total_discount);

    const safeDiscount = Math.min(
      Math.max(discountAmount, 0),
      originalSubtotal
    );

    return {
      shopify_line_item_id: String(item.id),
      shopify_product_id:
        item.product_id == null ? null : String(item.product_id),
      shopify_variant_id:
        item.variant_id == null ? null : String(item.variant_id),
      product_title: item.title || item.name || "Shopify product",
      quantity,
      original_subtotal: Number(originalSubtotal.toFixed(2)),
      discount_amount: Number(safeDiscount.toFixed(2)),
      commission_basis: Number(
        (originalSubtotal - safeDiscount).toFixed(2)
      ),
    };
  });

  return {
    shopify_order_id: String(order.id),
    order_number: String(order.name || order.order_number || order.id),
    currency: order.currency || "USD",
    financial_status: order.financial_status || "unknown",
    shopify_created_at: order.created_at || null,
    shopify_updated_at: order.updated_at || null,
    cancelled_at: order.cancelled_at || null,
    items,
  };
}
