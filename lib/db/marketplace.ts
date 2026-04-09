import { createClient } from '@/lib/supabase/server';
import type { CarWithImages, MarketplaceCar, PriceEvaluation } from '@/types/car';
import type { CarFuel, CarTransmission } from '@/types/database';

export interface MarketplaceFilters {
  q?: string;
  make?: string;
  model?: string;
  models?: string[];
  /** FK to car_model_variants.id — precise variant filter for catalog-linked listings. */
  variant_id?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxYear?: number;
  hasVideo?: boolean;
  fuel?: CarFuel;
  transmission?: CarTransmission;
  quick?: 'below_price' | 'newest' | 'low_km' | 'germany' | 'verified' | 'damaged';
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'year_asc';
  limit?: number;
}

export interface MarketplaceResult {
  cars: MarketplaceCar[];
  total: number;
}

const MIN_SIMILAR_LISTINGS = 5;

function evaluatePriceLevel(difference: number): Pick<PriceEvaluation, 'level' | 'label'> {
  if (difference <= -0.2) return { level: 'excellent', label: 'ODLIČNA CIJENA' };
  if (difference <= -0.1) return { level: 'very_good', label: 'VRLO DOBRA CIJENA' };
  if (difference <= 0.1) return { level: 'fair', label: 'DOBRA CIJENA' };
  if (difference <= 0.2) return { level: 'high', label: 'VISOKA CIJENA' };
  return { level: 'overpriced', label: 'PRESKUPO' };
}

function buildTrendText(difference: number): string {
  const percent = Math.round(Math.abs(difference) * 100);

  if (Math.abs(difference) <= 0.05) {
    return 'oko tržišne cijene';
  }

  if (difference < 0) {
    return `${percent}% ispod tržišta`;
  }

  return `${percent}% iznad tržišta`;
}

async function buildPriceEvaluation(
  supabase: Awaited<ReturnType<typeof createClient>>,
  car: CarWithImages,
): Promise<PriceEvaluation | null> {
  if (!car.make || !car.model || !car.year || car.price <= 0) {
    return null;
  }

  const yearMin = car.year - 2;
  const yearMax = car.year + 2;

  const { data: similarCars, error } = await supabase
    .from('cars')
    .select('id, price')
    .in('status', ['published', 'ready'])
    .ilike('make', car.make)
    .ilike('model', car.model)
    .gte('year', yearMin)
    .lte('year', yearMax)
    .gt('price', 0)
    .neq('id', car.id);

  if (error) {
    console.error('Error building price evaluation:', error);
    return null;
  }

  const validPrices = (similarCars || [])
    .map((item) => item.price)
    .filter((price): price is number => typeof price === 'number' && price > 0);

  if (validPrices.length < MIN_SIMILAR_LISTINGS) {
    return null;
  }

  const marketPrice = validPrices.reduce((sum, price) => sum + price, 0) / validPrices.length;
  if (!marketPrice || marketPrice <= 0) {
    return null;
  }

  const difference = (car.price - marketPrice) / marketPrice;
  const percentDifference = Math.round(Math.abs(difference) * 100);
  const { level, label } = evaluatePriceLevel(difference);
  const trendText = buildTrendText(difference);

  return {
    level,
    label,
    marketPrice,
    difference,
    percentDifference,
    trendText,
    comparableCount: validPrices.length,
    tooltip: `Procjena bazirana na ${validPrices.length} sličnih oglasa`,
  };
}

/**
 * Search and filter cars for the marketplace.
 */
export async function searchCars(filters: MarketplaceFilters): Promise<MarketplaceResult> {
  const supabase = await createClient();

  let query = supabase
    .from('cars')
    .select(`*, images:car_images(*)`, { count: 'exact' })
    .in('status', ['published', 'ready']);

  // Full-text search across multiple fields
  if (filters.q && filters.q.trim()) {
    const searchTerm = `%${filters.q.trim()}%`;
    query = query.or(
      `title.ilike.${searchTerm},make.ilike.${searchTerm},model.ilike.${searchTerm},description.ilike.${searchTerm},city.ilike.${searchTerm}`,
    );
  }

  // Make / model filters (text-based for backward compat with old listings)
  if (filters.make) {
    query = query.ilike('make', filters.make);
  }
  if (filters.models && filters.models.length > 0) {
    query = query.in('model', filters.models);
  } else if (filters.model) {
    query = query.ilike('model', filters.model);
  }

  // Variant FK filter — precise match for catalog-linked listings (migration 012).
  // Applied in addition to (not instead of) the model text filter.
  if (filters.variant_id) {
    query = query.eq('variant_id', filters.variant_id);
  }

  if (filters.city) {
    query = query.ilike('city', filters.city);
  }

  // Price range
  if (filters.minPrice !== undefined && filters.minPrice > 0) {
    query = query.gte('price', filters.minPrice);
  }
  if (filters.maxPrice !== undefined && filters.maxPrice > 0) {
    query = query.lte('price', filters.maxPrice);
  }

  // Year range
  if (filters.minYear !== undefined && filters.minYear > 0) {
    query = query.gte('year', filters.minYear);
  }
  if (filters.maxYear !== undefined && filters.maxYear > 0) {
    query = query.lte('year', filters.maxYear);
  }

  // Video filter
  if (filters.hasVideo) {
    query = query.not('video_url', 'is', null);
  }

  // Fuel filter (migration 012)
  if (filters.fuel) {
    query = query.eq('fuel', filters.fuel);
  }

  // Transmission filter (migration 012)
  if (filters.transmission) {
    query = query.eq('transmission', filters.transmission);
  }

  // Quick filters
  if (filters.quick === 'below_price') {
    query = query.in('price_evaluation', ['excellent', 'very_good']);
  }

  if (filters.quick === 'low_km') {
    query = query.lte('mileage', 80000);
  }

  if (filters.quick === 'germany') {
    query = query.or(
      'origin.ilike.%njema%,description.ilike.%njema%,make.ilike.VW,make.ilike.BMW,make.ilike.Mercedes,make.ilike.Audi,make.ilike.Opel',
    );
  }

  if (filters.quick === 'verified') {
    query = query.not('phone_verified_at', 'is', null);
  }

  if (filters.quick === 'damaged') {
    query = query.not('damage_status', 'is', null);
    query = query.not('damage_status', 'ilike', 'none');
    query = query.not('damage_status', 'ilike', 'neoštećeno');
  }

  // Sorting
  const effectiveSort = filters.quick === 'newest' ? 'newest' : filters.sort;
  switch (effectiveSort) {
    case 'price_asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('price', { ascending: false });
      break;
    case 'year_desc':
      query = query.order('year', { ascending: false });
      break;
    case 'year_asc':
      query = query.order('year', { ascending: true });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const limit = filters.limit || 24;
  query = query.limit(limit);

  const { data, error, count } = await query;

  if (error) {
    console.error('Error searching cars:', error);
    return { cars: [], total: 0 };
  }

  const baseCars: CarWithImages[] = (data || []).map((car) => ({
    ...car,
    images: car.images || [],
  }));

  const cars: MarketplaceCar[] = await Promise.all(
    baseCars.map(async (car) => ({
      ...car,
      priceEvaluation: await buildPriceEvaluation(supabase, car),
    })),
  );

  return { cars, total: count || 0 };
}

/**
 * Parse URL search params into MarketplaceFilters.
 */
export function parseMarketplaceFilters(
  searchParams: URLSearchParams | Record<string, string | string[] | undefined>,
): MarketplaceFilters {
  const filters: MarketplaceFilters = {};

  const getString = (key: string): string | undefined => {
    const value =
      searchParams instanceof URLSearchParams
        ? searchParams.get(key)
        : searchParams[key];
    return typeof value === 'string' ? value : undefined;
  };

  const getNumber = (key: string): number | undefined => {
    const value = getString(key);
    if (!value) return undefined;
    const num = parseInt(value, 10);
    return isNaN(num) ? undefined : num;
  };

  filters.q = getString('q');
  filters.make = getString('make');
  filters.model = getString('model');
  const modelsParam = getString('models');
  if (modelsParam) {
    filters.models = modelsParam
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
  }
  filters.variant_id = getString('variant_id');
  filters.city = getString('city');
  filters.minPrice = getNumber('minPrice');
  filters.maxPrice = getNumber('maxPrice');
  filters.minYear = getNumber('minYear');
  filters.maxYear = getNumber('maxYear');

  const hasVideoParam = getString('hasVideo');
  filters.hasVideo = hasVideoParam === '1' || hasVideoParam === 'true';

  // Fuel filter
  const fuelParam = getString('fuel');
  const validFuels: CarFuel[] = ['petrol', 'diesel', 'hybrid', 'electric', 'lpg', 'cng', 'other'];
  if (fuelParam && validFuels.includes(fuelParam as CarFuel)) {
    filters.fuel = fuelParam as CarFuel;
  }

  // Transmission filter
  const transmissionParam = getString('transmission');
  const validTransmissions: CarTransmission[] = ['manual', 'automatic', 'semi-automatic', 'cvt', 'other'];
  if (transmissionParam && validTransmissions.includes(transmissionParam as CarTransmission)) {
    filters.transmission = transmissionParam as CarTransmission;
  }

  const sortParam = getString('sort');
  if (
    sortParam &&
    ['newest', 'price_asc', 'price_desc', 'year_desc', 'year_asc'].includes(sortParam)
  ) {
    filters.sort = sortParam as MarketplaceFilters['sort'];
  }

  const quickParam = getString('quick');
  if (
    quickParam &&
    ['below_price', 'newest', 'low_km', 'germany', 'verified', 'damaged'].includes(quickParam)
  ) {
    filters.quick = quickParam as MarketplaceFilters['quick'];
  }

  return filters;
}

/**
 * Build URL search params from filters.
 */
export function buildFilterParams(filters: MarketplaceFilters): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.q) params.set('q', filters.q);
  if (filters.make) params.set('make', filters.make);
  if (filters.models && filters.models.length > 0) params.set('models', filters.models.join(','));
  else if (filters.model) params.set('model', filters.model);
  if (filters.variant_id) params.set('variant_id', filters.variant_id);
  if (filters.city) params.set('city', filters.city);
  if (filters.minPrice) params.set('minPrice', filters.minPrice.toString());
  if (filters.maxPrice) params.set('maxPrice', filters.maxPrice.toString());
  if (filters.minYear) params.set('minYear', filters.minYear.toString());
  if (filters.maxYear) params.set('maxYear', filters.maxYear.toString());
  if (filters.hasVideo) params.set('hasVideo', '1');
  if (filters.fuel) params.set('fuel', filters.fuel);
  if (filters.transmission) params.set('transmission', filters.transmission);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.quick) params.set('quick', filters.quick);

  return params;
}
