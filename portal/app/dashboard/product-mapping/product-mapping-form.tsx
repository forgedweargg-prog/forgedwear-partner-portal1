"use client";

import { useEffect, useState } from "react";

type Organization = {
  id: string;
  name: string;
  commission_rate: number;
};

type Product = {
  id: string;
  title: string;
  status: string;
  variants: {
    id: string;
    title: string;
    sku: string | null;
  }[];
};

export default function ProductMappingForm({
  organizations,
}: {
  organizations: Organization[];
}) {
  const [organizationId, setOrganizationId] = useState("");
  const [productId, setProductId] = useState("");
  const [variantId, setVariantId] = useState("");
  const [rate, setRate] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch("/api/admin/shopify-products");
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not load Shopify products.");
        }

        setProducts(result.products || []);
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : "Could not load products."
        );
      } finally {
        setLoadingProducts(false);
      }
    }

    loadProducts();
  }, []);

  const selectedProduct = products.find(
    (product) => product.id === productId
  );

  function selectOrganization(id: string) {
    setOrganizationId(id);
    const organization = organizations.find((item) => item.id === id);
    setRate(organization ? String(organization.commission_rate) : "");
  }

  async function saveMapping(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSaving(true);

    try {
      const response = await fetch("/api/admin/product-mapping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organization_id: organizationId,
          shopify_product_id: productId,
          shopify_variant_id: variantId || null,
          commission_rate: Number(rate),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not save product mapping.");
      }

      setMessage("Product mapping saved successfully.");
      setVariantId("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not save mapping."
      );
    } finally {
      setSaving(false);
    }
  }

  const fieldClass =
    "w-full rounded-lg border border-white/10 bg-[#171717] px-4 py-3 text-sm text-white";

  return (
    <div className="max-w-2xl">
      <form onSubmit={saveMapping} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Partner organization
          </label>
          <select
            required
            value={organizationId}
            onChange={(event) => selectOrganization(event.target.value)}
            className={fieldClass}
          >
            <option value="">Select an organization</option>
            {organizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Shopify product
          </label>
          <select
            required
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value);
              setVariantId("");
            }}
            className={fieldClass}
            disabled={loadingProducts}
          >
            <option value="">
              {loadingProducts ? "Loading Shopify products..." : "Select a product"}
            </option>
            {products
              .filter((product) => product.status === "ACTIVE")
              .map((product) => (
                <option key={product.id} value={product.id}>
                  {product.title}
                </option>
              ))}
          </select>
          <p className="mt-2 text-xs text-gray-500">
            Products are loaded directly from your Shopify store.
          </p>
        </div>

        {selectedProduct && selectedProduct.variants.length > 1 && (
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Specific variant (optional)
            </label>
            <select
              value={variantId}
              onChange={(event) => setVariantId(event.target.value)}
              className={fieldClass}
            >
              <option value="">All variants of this product</option>
              {selectedProduct.variants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Commission rate (%)
          </label>
          <input
            required
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={rate}
            onChange={(event) => setRate(event.target.value)}
            placeholder="e.g. 20"
            className={fieldClass}
          />
        </div>

        <button
          type="submit"
          disabled={saving || loadingProducts || !productId || !organizationId}
          className="rounded-lg bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-500 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Product Mapping"}
        </button>

        {message && (
          <p className="text-sm text-gray-300" role="status">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}
