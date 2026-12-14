import type { Metadata } from "next";
import { ProductCard } from "@/components/builder/ProductCard";

export const metadata: Metadata = {
  title: "ProductCard preview",
  robots: { index: false, follow: false },
};

export default function ProductCardPreviewPage() {
  return (
    <main className="mx-auto flex max-w-300 flex-col gap-8 p-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm text-slate">Static source</p>
        <ProductCard
          staticName="Cascade 3L Shell"
          staticPrice={389}
          staticImage="https://cdn.builder.io/api/v1/image/assets%2F3a593c5220b04d469e25606e2987ebc0%2Fc3315582135048928ae156b3ee7b8b59"
          staticImageAlt="Cascade 3L Shell"
          staticHref="/products/cascade-3l-shell"
          staticBadge="Best Seller"
          attributes={{}}
        />
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-slate">Shopify source</p>
        <ProductCard source="shopify" shopifyHandle="ocean-blue-shirt" attributes={{}} />
      </div>
    </main>
  );
}
