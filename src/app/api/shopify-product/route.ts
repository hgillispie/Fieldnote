import { NextResponse } from "next/server";

import { fetchShopifyProductByHandle } from "@/lib/commerce/shopify";

export async function GET(request: Request) {
  const handle = new URL(request.url).searchParams.get("handle");
  if (!handle) return NextResponse.json({ error: "handle is required" }, { status: 400 });

  try {
    const product = await fetchShopifyProductByHandle(handle);
    if (!product) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({
      name: product.title,
      price: product.priceAmount,
      currency: product.priceCurrency,
      image: product.imageUrl,
      imageAlt: product.imageAlt,
      href: `/products/${product.handle}`,
      badge:
        product.tag === "best-seller" ? "Best Seller" : product.tag === "new-arrival" ? "New" : undefined,
    });
  } catch (error) {
    console.error("Shopify product lookup failed:", error);
    return NextResponse.json({ error: "lookup failed" }, { status: 502 });
  }
}
