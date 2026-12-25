import { connectDB, rethrowIfDatabaseDown } from '@/lib/db/connect';
import { Product as ProductModel } from '@/lib/db/models/Product';
import { Category as CategoryModel } from '@/lib/db/models/Category';
import { Vendor as VendorModel } from '@/lib/db/models/Vendor';
import { serializeProduct, serializeProductWithVendor } from '@/lib/db/serialize';
import { getAllCategories } from '@/lib/data/categories';
import type { Category, Product, ProductWithVendor, ProductStatus } from '@/types/database';

// Models passed explicitly so populate works in isolated serverless functions.
const VENDOR_POPULATE = { path: 'vendor_id', select: 'slug name status', model: VendorModel };
const CATEGORY_POPULATE = { path: 'category_id', select: 'slug name_en', model: CategoryModel };

interface GetApprovedProductsOptions {
  categorySlug?: string;
  vendorSlug?: string;
  limit?: number;
}

// NOTE: this app has no DB-level row security (unlike the earlier Postgres/RLS
// version) — every read/write here must explicitly filter by status/ownership
// in code. This function always filters to approved products of verified
// vendors for the public storefront.
export async function getApprovedProducts(
  options: GetApprovedProductsOptions = {}
): Promise<ProductWithVendor[]> {
  try {
    const conn = await connectDB();
    if (!conn) return [];

    const filter: Record<string, unknown> = { status: 'approved', unlisted: { $ne: true } };

    if (options.categorySlug) {
      const category = await CategoryModel.findOne({ slug: options.categorySlug }).select('_id').lean();
      if (!category) return [];
      filter.category_id = category._id;
    }

    if (options.vendorSlug) {
      const vendor = await VendorModel.findOne({ slug: options.vendorSlug, status: 'verified' })
        .select('_id')
        .lean();
      if (!vendor) return [];
      filter.vendor_id = vendor._id;
    }

    let query = ProductModel.find(filter)
      .populate(VENDOR_POPULATE)
      .populate(CATEGORY_POPULATE)
      .sort({ createdAt: -1 });
    if (options.limit) query = query.limit(options.limit);

    const docs = await query.lean();
    // Public storefront must only ever show products whose vendor is verified.
    return docs
      .filter((d) => (d.vendor_id as unknown as { status: string } | null)?.status === 'verified')
      .map(serializeProductWithVendor);
  } catch (err) {
    rethrowIfDatabaseDown(err);
    console.error('Error fetching approved products:', err);
    return [];
  }
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Storefront search: matches every word of the query (in any order) against the
// product's titles, description and farm origin, or its category / farmer name.
// Same visibility rules as getApprovedProducts.
export async function searchApprovedProducts(
  query: string,
  limit = 48,
  categoriesPromise?: Promise<Category[]>
): Promise<ProductWithVendor[]> {
  const words = [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))].slice(0, 6);
  if (words.length === 0) return [];

  const [categories, vendors] = await Promise.all([
    categoriesPromise ?? getAllCategories(),
    connectDB().then((conn) => conn
      ? VendorModel.find({ status: 'verified' }).select('slug name hindi_name status').lean().exec()
      : []),
  ]);
  if (vendors.length === 0) return [];

  const wordClauses = words.map((word) => {
    // A plural already contains its singular as a prefix.
    const term = word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word;
    const rx = new RegExp(escapeRegex(term), 'i');
    const categoryIds = categories
      .filter((c) => [c.name_en, c.name_hi ?? '', c.slug].some((name) => rx.test(name)))
      .map((c) => c.id);
    const vendorIds = vendors
      .filter((v) => [v.name, v.hindi_name ?? ''].some((name) => rx.test(name)))
      .map((v) => v._id);
    return {
      $or: [
        { title: rx },
        { hindi_title: rx },
        { description: rx },
        { farm_origin: rx },
        ...(categoryIds.length ? [{ category_id: { $in: categoryIds } }] : []),
        ...(vendorIds.length ? [{ vendor_id: { $in: vendorIds } }] : []),
      ],
    };
  });

  const docs = await ProductModel.find({
    status: 'approved',
    unlisted: { $ne: true },
    vendor_id: { $in: vendors.map((vendor) => vendor._id) },
    $and: wordClauses,
  })
    .sort({ rating: -1, createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();

  const vendorsById = new Map(vendors.map((vendor) => [String(vendor._id), vendor]));
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  return docs.map((doc) => {
    const category = categoriesById.get(String(doc.category_id));
    return serializeProductWithVendor({
      ...doc,
      vendor_id: vendorsById.get(String(doc.vendor_id)),
      category_id: category
        ? { _id: category.id, slug: category.slug, name_en: category.name_en }
        : { _id: doc.category_id },
    });
  });
}

export async function getProductBySlug(slug: string): Promise<ProductWithVendor | null> {
  try {
    const conn = await connectDB();
    if (!conn) return null;
    const doc = await ProductModel.findOne({ slug, status: 'approved' })
      .populate(VENDOR_POPULATE)
      .populate(CATEGORY_POPULATE)
      .lean();
    if (!doc) return null;
    if ((doc.vendor_id as unknown as { status: string } | null)?.status !== 'verified') return null;
    return serializeProductWithVendor(doc);
  } catch (err) {
    rethrowIfDatabaseDown(err);
    console.error(`Error fetching product by slug "${slug}":`, err);
    return null;
  }
}

export async function getProductById(id: string): Promise<Product | null> {
  try {
    const conn = await connectDB();
    if (!conn) return null;
    const doc = await ProductModel.findById(id).lean().catch(() => null);
    return doc ? serializeProduct(doc) : null;
  } catch (err) {
    rethrowIfDatabaseDown(err);
    console.error(`Error fetching product by id "${id}":`, err);
    return null;
  }
}

export async function getOwnProducts(vendorId: string): Promise<Product[]> {
  try {
    const conn = await connectDB();
    if (!conn) return [];
    const docs = await ProductModel.find({ vendor_id: vendorId }).sort({ createdAt: -1 }).lean();
    return docs.map(serializeProduct);
  } catch (err) {
    rethrowIfDatabaseDown(err);
    console.error(`Error fetching own products for vendor "${vendorId}":`, err);
    return [];
  }
}

// Admin-only reads — no status/ownership restriction.
export async function getAllProductsForAdmin(status?: ProductStatus): Promise<ProductWithVendor[]> {
  try {
    const conn = await connectDB();
    if (!conn) return [];
    const filter = status ? { status } : {};
    const docs = await ProductModel.find(filter)
      .populate(VENDOR_POPULATE)
      .populate(CATEGORY_POPULATE)
      .sort({ createdAt: -1 })
      .lean();
    return docs.map(serializeProductWithVendor);
  } catch (err) {
    rethrowIfDatabaseDown(err);
    console.error('Error fetching admin products:', err);
    return [];
  }
}

export async function getProductByIdForAdmin(id: string): Promise<ProductWithVendor | null> {
  try {
    const conn = await connectDB();
    if (!conn) return null;
    const doc = await ProductModel.findById(id)
      .populate(VENDOR_POPULATE)
      .populate(CATEGORY_POPULATE)
      .lean()
      .catch(() => null);
    return doc ? serializeProductWithVendor(doc) : null;
  } catch (err) {
    rethrowIfDatabaseDown(err);
    console.error(`Error fetching admin product by id "${id}":`, err);
    return null;
  }
}

// Batch Verifier lookup across the whole catalogue (approved products of
// verified farmers, hidden test items included). Case-insensitive.
export async function getApprovedProductByBatchCode(code: string): Promise<ProductWithVendor | null> {
  const clean = code.trim().slice(0, 40);
  if (!clean) return null;
  try {
    const conn = await connectDB();
    if (!conn) return null;
    const doc = await ProductModel.findOne({
      status: 'approved',
      batch_code: new RegExp(`^${clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    })
      .populate(VENDOR_POPULATE)
      .populate(CATEGORY_POPULATE)
      .lean();
    if (!doc) return null;
    if ((doc.vendor_id as unknown as { status: string } | null)?.status !== 'verified') return null;
    return serializeProductWithVendor(doc);
  } catch (err) {
    rethrowIfDatabaseDown(err);
    console.error(`Error looking up batch code "${clean}":`, err);
    return null;
  }
}
