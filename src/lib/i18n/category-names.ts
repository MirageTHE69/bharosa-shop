import type { Lang } from '@/lib/i18n/translations';
import type { Category } from '@/types/database';

// Gujarati names by category slug (Hindi comes from the database's name_hi).
const GUJARATI: Record<string, string> = {
  ghee: 'A2 દેશી ગાયનું બિલોના ઘી',
  spices: 'હાથથી દળેલા મસાલા',
  honey: 'શુદ્ધ જંગલી કાચું મધ',
  oils: 'લાકડાની ઘાણીનું તેલ',
  grains: 'ઓર્ગેનિક અનાજ અને મિલેટ્સ',
  pulses: 'પોલિશ વગરની ઓર્ગેનિક દાળ',
  teas: 'પરંપરાગત હર્બલ ચા',
  dryfruits: 'કુદરતી સૂકા મેવા',
};

export function categoryName(category: Pick<Category, 'slug' | 'name_en' | 'name_hi'>, lang: Lang): string {
  if (lang === 'hi') return category.name_hi || category.name_en;
  if (lang === 'gu') return GUJARATI[category.slug] || category.name_en;
  return category.name_en;
}

// Product titles: Hindi has its own title; Gujarati falls back to English.
export function productTitle(product: { title: string; hindi_title: string | null }, lang: Lang): string {
  return lang === 'hi' && product.hindi_title ? product.hindi_title : product.title;
}
