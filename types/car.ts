import type { CarWithImages } from './database';

// Re-export types from database.ts for convenience
export type {
  Car,
  CarInsert,
  CarUpdate,
  CarImage,
  CarImageInsert,
  CarWithImages,
  CarWithImagesAndLogs,
  CarStatus,
  CarFuel,
  CarTransmission,
  PublishLog,
  PublishLogInsert,
  PublishStage,
} from './database';

// Re-export const label maps (value exports, not type exports)
export { FUEL_LABELS, TRANSMISSION_LABELS } from './database';

// Form types for car creation/editing
export type PriceEvaluationLevel =
  | 'excellent'
  | 'very_good'
  | 'fair'
  | 'high'
  | 'overpriced';

export type PriceEvaluation = {
  level: PriceEvaluationLevel;
  label: 'ODLIČNA CIJENA' | 'VRLO DOBRA CIJENA' | 'DOBRA CIJENA' | 'VISOKA CIJENA' | 'PRESKUPO';
  marketPrice: number;
  difference: number;
  percentDifference: number;
  trendText: string;
  comparableCount: number;
  tooltip: string;
};

export type MarketplaceCar = CarWithImages & {
  priceEvaluation: PriceEvaluation | null;
};

export type CarFormData = {
  // ── Core fields ──────────────────────────────────────────────────────────────
  title: string;
  /** Plain-text make name (e.g. "BMW"). Always set. */
  make: string;
  /** Plain-text model name (e.g. "3 Series"). Always set. */
  model: string;
  year: number;
  /** Mileage in km. Maps to cars.mileage column. */
  mileage?: number;
  price: number;
  currency: string;
  description: string;
  contact_name: string;
  contact_phone: string;
  city: string;

  // ── Catalog FK fields (migration 012) ────────────────────────────────────────
  /** UUID of car_makes row. Optional — null for legacy/admin-created listings. */
  make_id?: string | null;
  /** UUID of car_model_groups row (the "Model/Series" layer). */
  model_id?: string | null;
  /** UUID of car_model_variants row. Optional. */
  variant_id?: string | null;

  // ── Listing detail fields (migration 012) ────────────────────────────────────
  fuel?: string | null;
  transmission?: string | null;
  /** Engine displacement in cc. */
  engine_cc?: number | null;
  /** Engine power in kW. */
  power_kw?: number | null;
  /** Number of doors: 2, 3, 4, or 5. */
  doors?: number | null;
};
