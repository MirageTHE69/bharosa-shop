// Batch codes are stored upper-case with only letters, digits and dashes.
function readBatchCode(formData: FormData): string | null {
  const raw = String(formData.get('batchCode') ?? '').trim().toUpperCase().replace(/\s+/g, '-');
  const clean = raw.replace(/[^A-Z0-9-]/g, '').slice(0, 40);
  return clean || null;
}

export function readProductFields(formData: FormData) {
  return {
    category_id: String(formData.get('categoryId') ?? ''),
    title: String(formData.get('title') ?? '').trim(),
    hindi_title: String(formData.get('hindiTitle') ?? '').trim() || null,
    description: String(formData.get('description') ?? '').trim() || null,
    price: Number(formData.get('price') ?? 0),
    original_price: formData.get('originalPrice') ? Number(formData.get('originalPrice')) : null,
    weight: String(formData.get('weight') ?? '').trim() || null,
    image_url: String(formData.get('imageUrl') ?? '').trim() || null,
    batch_code: readBatchCode(formData),
    lab_pesticide_ppm: String(formData.get('labPesticidePpm') ?? '').trim() || null,
    lab_purity_score: String(formData.get('labPurityScore') ?? '').trim() || null,
    harvest_date: String(formData.get('harvestDate') ?? '').trim() || null,
    farm_origin: String(formData.get('farmOrigin') ?? '').trim() || null,
  };
}

// Admin-only switches (rendered only on the admin edit form).
export function readAdminProductFlags(formData: FormData) {
  return {
    unlisted: formData.get('unlisted') === 'on',
    free_shipping: formData.get('freeShipping') === 'on',
  };
}

// batch_code has a sparse unique index, so an empty code must be removed rather
// than saved as null.
export function toProductUpdate<T extends { batch_code: string | null }>(fields: T) {
  const { batch_code, ...rest } = fields;
  return batch_code ? { ...rest, batch_code } : { ...rest, $unset: { batch_code: 1 } };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function isDuplicateBatchCode(err: any): boolean {
  return err?.code === 11000 && Boolean(err?.keyPattern?.batch_code ?? /batch_code/.test(String(err?.message)));
}

export const DUPLICATE_BATCH_CODE = 'This batch code is already used by another product. Please use a unique batch code.';
