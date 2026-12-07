import { NextResponse } from "next/server";
import { getProducts } from "@/services/productService";
import { getCategories } from "@/services/categoryService";

export async function GET() {
  try {
    const [products, categories] = await Promise.all([
      getProducts({ publishedOnly: true }),
      getCategories(true),
    ]);

    const serializedProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      shortDescription: p.shortDescription,
      price: Number(p.price),
      salePrice: p.salePrice ? Number(p.salePrice) : null,
      sku: p.sku,
      categoryId: p.categoryId,
      categoryName: p.category?.name || "Bakery",
      categorySlug: p.category?.slug || "bakery",
      mainImage: p.mainImage,
      available: p.available,
      trackInventory: p.trackInventory ?? true,
      stockQuantity: p.stockQuantity ?? 100,
      lowStockThreshold: p.lowStockThreshold ?? 5,
      isLowStock: Boolean(p.trackInventory) && (p.stockQuantity ?? 100) <= (p.lowStockThreshold ?? 5),
      variants: p.variants || [],
    }));

    const serializedCategories = categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    }));

    return NextResponse.json(
      {
        success: true,
        timestamp: new Date().toISOString(),
        products: serializedProducts,
        categories: serializedCategories,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/pos/products error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load POS products." },
      { status: 500 }
    );
  }
}
