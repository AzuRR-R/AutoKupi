// Database types generated from Supabase schema

export type CarStatus = 'draft' | 'ready' | 'publishing' | 'published' | 'failed';

export type PublishStage = 
  | 'video_generate' 
  | 'ig_upload' 
  | 'ig_publish' 
  | 'fb_upload' 
  | 'fb_publish';

// ── Fuel & Transmission enums (migration 012) ─────────────────────────────────

export type CarFuel =
  | 'petrol'
  | 'diesel'
  | 'hybrid'
  | 'electric'
  | 'lpg'
  | 'cng'
  | 'other';

export type CarTransmission =
  | 'manual'
  | 'automatic'
  | 'semi-automatic'
  | 'cvt'
  | 'other';

/** Human-readable labels for fuel types (Bosnian UI) */
export const FUEL_LABELS: Record<CarFuel, string> = {
  petrol: 'Benzin',
  diesel: 'Dizel',
  hybrid: 'Hibrid',
  electric: 'Električni',
  lpg: 'LPG / Plin',
  cng: 'CNG / Metan',
  other: 'Ostalo',
};

/** Human-readable labels for transmission types (Bosnian UI) */
export const TRANSMISSION_LABELS: Record<CarTransmission, string> = {
  manual: 'Manuelni',
  automatic: 'Automatski',
  'semi-automatic': 'Poluautomatski',
  cvt: 'CVT',
  other: 'Ostalo',
};

export interface Car {
  id: string;
  created_at: string;
  updated_at: string;
  title: string;
  /** Plain-text make name — kept for backward compat. Use make_id for new listings. */
  make: string;
  /** Plain-text model/variant name — kept for backward compat. Use model_id/variant_id for new listings. */
  model: string;
  year: number;
  /** Mileage in km. Column name in DB is "mileage" — treat as mileage_km in code. */
  mileage: number | null;
  price: number;
  currency: string;
  description: string | null;
  contact_name: string;
  contact_phone: string;
  city: string;
  status: CarStatus;
  public_slug: string;
  cover_image_url: string | null;
  video_url: string | null;
  ig_media_id: string | null;
  fb_post_id: string | null;
  /** Owner of the listing (set via migration 002). Null for admin-created cars. */
  user_id?: string | null;

  // ── Catalog FK columns (migration 012) ──────────────────────────────────────
  /** FK to car_makes.id. Null for listings created before migration 012. */
  make_id?: string | null;
  /** FK to car_model_groups.id (the "Model/Series" layer). Null for old listings. */
  model_id?: string | null;
  /** FK to car_model_variants.id. Null when no variant selected or old listing. */
  variant_id?: string | null;

  // ── Listing detail fields (migration 012) ────────────────────────────────────
  fuel?: CarFuel | null;
  transmission?: CarTransmission | null;
  /** Engine displacement in cc (e.g. 1998 for 2.0L). */
  engine_cc?: number | null;
  /** Engine power in kW (e.g. 110 kW ≈ 150 hp). */
  power_kw?: number | null;
  /** Number of doors: 2, 3, 4, or 5. */
  doors?: number | null;

  // ── Extended vehicle specs (migration 018_vehicle_spec_fields) ─────────────
  drivetrain?: string | null;
  gear_count?: string | null;
  door_count?: string | null;
  ownership?: string | null;
  seat_count?: string | null;
  steering_side?: string | null;
  damage_status?: string | null;
  emission_standard?: string | null;
  climate_type?: string | null;
  exterior_color?: string | null;
  body_type?: string | null;
  equipment?: string[] | null;
  safety?: string[] | null;
}

export interface CarImage {
  id: string;
  car_id: string;
  created_at: string;
  storage_path: string;
  public_url: string;
  sort_order: number;
}

export interface PublishLog {
  id: string;
  car_id: string;
  created_at: string;
  stage: PublishStage;
  ok: boolean;
  message: string | null;
  raw: Record<string, any> | null;
}

// Database insert types (without auto-generated fields)
export type CarInsert = Omit<Car, 'id' | 'created_at' | 'updated_at'>;
export type CarUpdate = Partial<Omit<Car, 'id' | 'created_at' | 'updated_at'>>;

export type CarImageInsert = Omit<CarImage, 'id' | 'created_at'>;
export type PublishLogInsert = Omit<PublishLog, 'id' | 'created_at'>;

// Extended types with relations
export interface CarWithImages extends Car {
  images: CarImage[];
}

export interface CarWithImagesAndLogs extends CarWithImages {
  logs: PublishLog[];
}

// ── Instagram integration types (migration 006) ───────────────────────────────

export interface PlatformIntegration {
  id: string;
  /** 'instagram' — IG Business publishing; 'facebook' — FB Page autopost */
  provider: 'instagram' | 'facebook';
  page_id: string;
  /**
   * Instagram Business Account user ID.
   * Populated for provider='instagram'; null for provider='facebook'.
   * Made nullable by migration 007.
   */
  ig_user_id: string | null;
  /** Never expose to client — server-only */
  access_token: string;
  token_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export type InstagramJobStatus = 'queued' | 'processing' | 'published' | 'failed';
export type InstagramPublishStage =
  | 'create_container'
  | 'publish_container'
  | 'container_status_poll'
  | 'publish_retry';

export interface InstagramPublishJob {
  id: string;
  car_id: string;
  status: InstagramJobStatus;
  attempt_count: number;
  last_error: string | null;
  ig_media_id: string | null;
  ig_permalink: string | null;
  created_at: string;
  updated_at: string;
  last_attempt_at: string | null;
}

export interface InstagramPublishLog {
  id: string;
  job_id: string;
  stage: InstagramPublishStage;
  request: Record<string, unknown> | null;
  response: Record<string, unknown> | null;
  error: string | null;
  created_at: string;
}

// ── Car Catalog types (migrations 009 + 010 + 012) ───────────────────────────

export interface CarMake {
  id: string;
  name: string;
  slug: string;
  source: string;
  /**
   * When false, make is hidden from the public catalog picker.
   * Added by migration 013. Authoritative visibility flag for car_makes.
   */
  is_visible: boolean;
  /**
   * Soft-delete flag from migration 010. is_visible is the canonical
   * visibility control for makes.
   * @deprecated Use is_visible instead.
   */
  is_active?: boolean;
  created_at: string;
}

/** NHTSA-sourced model (car_models table). Not used in posting flow. */
export interface CarModel {
  id: string;
  make_id: string;
  name: string;
  slug: string;
  source: string;
  created_at: string;
}

/**
 * Model line / series (car_model_groups table).
 * This is the "Model" layer in the Make → Model → Variant hierarchy.
 * Examples: "3 Series", "A4", "Golf", "Corolla".
 */
export interface CarModelGroup {
  id: string;
  make_id: string;
  name: string;
  slug: string;
  /** Display order within a make. Added by migration 010. */
  sort_order: number;
  /** When false, model line is hidden from public catalog. Added by migration 012. */
  is_active: boolean;
  created_at: string;
}

/**
 * Specific variant / trim (car_model_variants table).
 * This is the "Variant" layer in the Make → Model → Variant hierarchy.
 * Examples: "320d", "330i xDrive", "1.6 TDI", "GTI".
 */
export interface CarModelVariant {
  id: string;
  make_id: string;
  group_id: string | null;
  model_id: string | null;
  name: string;
  slug: string;
  source: string;
  status: 'approved' | 'pending';
  /** Display order within a group. Added by migration 010. */
  sort_order: number;
  /** When false, variant is hidden from public catalog. Added by migration 012. */
  is_active: boolean;
  created_at: string;
}

export type CatalogSuggestionStatus = 'pending' | 'approved' | 'rejected';

export interface CatalogSuggestion {
  id: string;
  make_name: string;
  group_name: string | null;
  model_name: string | null;
  variant_name: string | null;
  user_id: string | null;
  status: CatalogSuggestionStatus;
  created_at: string;
}

export type CatalogSuggestionInsert = Omit<CatalogSuggestion, 'id' | 'created_at'>;

export interface CatalogMeta {
  key: string;
  value: string;
  updated_at: string;
}

// ── Chat types (migration 004) ────────────────────────────────────────────────

export interface Conversation {
  id: string;
  car_id: string;
  buyer_id: string;
  seller_id: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

/** Conversation enriched with car title, last-message preview, and unread count. */
export interface ConversationWithDetails extends Conversation {
  car_title: string | null;
  last_message: string | null;
  last_message_at: string | null;
  /** Number of unread incoming messages for the current user in this conversation. */
  unread_count: number;
}
