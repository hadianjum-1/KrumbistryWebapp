import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { initialProducts, initialCategories } from "@/data/mockCatalog";
import { Product, ProductVariant } from "@/types";

type ProductWithCategory = Prisma.ProductGetPayload<{
  include: { category: true };
}>;

// In-memory cache for ultra-fast storefront page loads (<1ms)
const PRODUCT_CACHE_TTL_MS = 60 * 1000; // 60 seconds
let productsQueryCache: { [key: string]: { data: Product[]; expiresAt: number } } = {};
let productSlugCache: { [slug: string]: { data: Product | null; expiresAt: number } } = {};
let productIdCache: { [id: string]: { data: Product | null; expiresAt: number } } = {};
let variantsCache: { map: Record<string, ProductVariant[]>; expiresAt: number } | null = null;

export function invalidateProductsCache() {
  productsQueryCache = {};
  productSlugCache = {};
  productIdCache = {};
  variantsCache = null;
}

const VARIANT_KEY_PREFIX = "product_variants_";

async function getVariantsMap(): Promise<Record<string, ProductVariant[]>> {
  const now = Date.now();
  if (variantsCache && variantsCache.expiresAt > now) {
    return variantsCache.map;
  }

  try {
    const records = await db.siteSetting.findMany({
      where: { key: { startsWith: VARIANT_KEY_PREFIX } },
    });
    const map: Record<string, ProductVariant[]> = {};
    for (const rec of records) {
      const productId = rec.key.slice(VARIANT_KEY_PREFIX.length);
      try {
        const parsed = JSON.parse(rec.value);
        if (Array.isArray(parsed)) {
          map[productId] = parsed;
        }
      } catch {}
    }
    variantsCache = { map, expiresAt: now + PRODUCT_CACHE_TTL_MS };
    return map;
  } catch {
    return {};
  }
}

export async function getProductVariants(productId: string): Promise<ProductVariant[]> {
  const map = await getVariantsMap();
  return map[productId] || [];
}

async function saveProductVariants(productId: string, variants?: ProductVariant[]): Promise<void> {
  if (!variants) return;
  const key = `${VARIANT_KEY_PREFIX}${productId}`;
  const cleaned = variants.filter((v) => v.label && v.label.trim().length > 0);
  if (cleaned.length === 0) {
    await db.siteSetting.deleteMany({ where: { key } });
  } else {
    await db.siteSetting.upsert({
      where: { key },
      create: { key, value: JSON.stringify(cleaned) },
      update: { value: JSON.stringify(cleaned) },
    });
  }
  variantsCache = null;
}

function mapPrismaProductToDomain(p: ProductWithCategory, variants: ProductVariant[] = []): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    price: Number(p.price),
    salePrice: p.salePrice ? Number(p.salePrice) : null,
    sku: p.sku,
    categoryId: p.categoryId,
    category: p.category
      ? {
          id: p.category.id,
          name: p.category.name,
          slug: p.category.slug,
          description: p.category.description,
          active: p.category.active,
          sortOrder: p.category.sortOrder,
        }
      : undefined,
    mainImage: p.mainImage,
    gallery: p.gallery || [],
    ingredients: p.ingredients || [],
    allergens: p.allergens || [],
    size: p.size,
    weight: p.weight,
    servings: p.servings,
    preparationTime: p.preparationTime,
    variants,
    featured: p.featured,
    bestseller: p.bestseller,
    available: p.available,
    published: p.published,
    stockQuantity: p.stockQuantity ?? 100,
    trackInventory: p.trackInventory ?? true,
    lowStockThreshold: p.lowStockThreshold ?? 5,
    sortOrder: p.sortOrder,
    createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export async function getProducts(options?: {
  categoryId?: string;
  categorySlug?: string;
  featured?: boolean;
  bestseller?: boolean;
  publishedOnly?: boolean;
  search?: string;
}): Promise<Product[]> {
  const cacheKey = JSON.stringify(options || {});
  const now = Date.now();
  const cached = productsQueryCache[cacheKey];

  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  try {
    const where: Prisma.ProductWhereInput = {};

    if (options?.publishedOnly !== false) {
      where.published = true;
    }
    if (options?.featured !== undefined) {
      where.featured = options.featured;
    }
    if (options?.bestseller !== undefined) {
      where.bestseller = options.bestseller;
    }
    if (options?.categoryId) {
      where.categoryId = options.categoryId;
    }
    if (options?.categorySlug) {
      where.category = { slug: options.categorySlug };
    }
    if (options?.search) {
      where.OR = [
        { name: { contains: options.search, mode: "insensitive" } },
        { shortDescription: { contains: options.search, mode: "insensitive" } },
      ];
    }

    const products = await db.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    if (products.length > 0) {
      const variantsMap = await getVariantsMap();
      const mapped = products.map((p) => mapPrismaProductToDomain(p, variantsMap[p.id] || []));
      productsQueryCache[cacheKey] = {
        data: mapped,
        expiresAt: now + PRODUCT_CACHE_TTL_MS,
      };
      return mapped;
    }
  } catch (error) {
    console.warn("Database product query fallback:", error);
  }

  // Graceful fallback to initial catalog
  const fallback = initialProducts.filter((p) => {
    if (options?.publishedOnly !== false && !p.published) return false;
    if (options?.featured !== undefined && p.featured !== options.featured) return false;
    if (options?.bestseller !== undefined && p.bestseller !== options.bestseller) return false;
    if (options?.categoryId && p.categoryId !== options.categoryId) return false;
    if (options?.categorySlug) {
      const cat = initialCategories.find((c) => c.slug === options.categorySlug);
      if (!cat || p.categoryId !== cat.id) return false;
    }
    if (options?.search) {
      const q = options.search.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.shortDescription.toLowerCase().includes(q);
    }
    return true;
  });

  productsQueryCache[cacheKey] = {
    data: fallback,
    expiresAt: now + PRODUCT_CACHE_TTL_MS,
  };
  return fallback;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const now = Date.now();
  const cached = productSlugCache[slug];
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  try {
    const p = await db.product.findUnique({
      where: { slug },
      include: { category: true },
    });
    if (p) {
      const variants = await getProductVariants(p.id);
      const mapped = mapPrismaProductToDomain(p, variants);
      productSlugCache[slug] = {
        data: mapped,
        expiresAt: now + PRODUCT_CACHE_TTL_MS,
      };
      return mapped;
    }
  } catch (error) {
    console.warn("Database getProductBySlug fallback:", error);
  }

  const mock = initialProducts.find((p) => p.slug === slug) || null;
  productSlugCache[slug] = {
    data: mock,
    expiresAt: now + PRODUCT_CACHE_TTL_MS,
  };
  return mock;
}

export async function getProductById(id: string): Promise<Product | null> {
  const now = Date.now();
  const cached = productIdCache[id];
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  try {
    const p = await db.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (p) {
      const variants = await getProductVariants(p.id);
      const mapped = mapPrismaProductToDomain(p, variants);
      productIdCache[id] = {
        data: mapped,
        expiresAt: now + PRODUCT_CACHE_TTL_MS,
      };
      return mapped;
    }
  } catch (error) {
    console.warn("Database getProductById fallback:", error);
  }

  const mock = initialProducts.find((p) => p.id === id) || null;
  productIdCache[id] = {
    data: mock,
    expiresAt: now + PRODUCT_CACHE_TTL_MS,
  };
  return mock;
}

export async function createProduct(
  data: Prisma.ProductUncheckedCreateInput & { variants?: ProductVariant[] }
): Promise<Product> {
  invalidateProductsCache();
  const { variants, ...productData } = data;
  const p = await db.product.create({
    data: {
      name: productData.name,
      slug: productData.slug,
      shortDescription: productData.shortDescription,
      description: productData.description,
      price: productData.price,
      salePrice: productData.salePrice,
      sku: productData.sku,
      categoryId: productData.categoryId,
      mainImage: productData.mainImage,
      gallery: productData.gallery || [],
      ingredients: productData.ingredients || [],
      allergens: productData.allergens || [],
      size: productData.size,
      weight: productData.weight,
      servings: productData.servings,
      preparationTime: productData.preparationTime,
      featured: productData.featured ?? false,
      bestseller: productData.bestseller ?? false,
      available: productData.available ?? true,
      published: productData.published ?? true,
      stockQuantity: productData.stockQuantity ?? 100,
      trackInventory: productData.trackInventory ?? true,
      lowStockThreshold: productData.lowStockThreshold ?? 5,
      sortOrder: productData.sortOrder ?? 0,
    },
    include: { category: true },
  });

  if (variants && variants.length > 0) {
    await saveProductVariants(p.id, variants);
  }

  return mapPrismaProductToDomain(p, variants || []);
}

export async function updateProduct(
  id: string,
  data: Prisma.ProductUncheckedUpdateInput & { variants?: ProductVariant[] }
): Promise<Product> {
  invalidateProductsCache();
  const { variants, ...productData } = data;
  const p = await db.product.update({
    where: { id },
    data: productData,
    include: { category: true },
  });

  if (variants !== undefined) {
    await saveProductVariants(id, variants);
  }
  const latestVariants = variants !== undefined ? variants : await getProductVariants(id);

  return mapPrismaProductToDomain(p, latestVariants);
}

export async function deleteProduct(id: string): Promise<boolean> {
  invalidateProductsCache();

  await db.$transaction(async (tx) => {
    await tx.stockMovement.deleteMany({
      where: { productId: id },
    });

    await tx.orderItem.updateMany({
      where: { productId: id },
      data: { productId: null },
    });

    await tx.siteSetting.deleteMany({
      where: { key: `${VARIANT_KEY_PREFIX}${id}` },
    });

    await tx.product.delete({ where: { id } });
  });

  return true;
}
