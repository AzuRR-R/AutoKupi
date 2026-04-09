import { z } from 'zod';

const emptyToNull = (value: unknown) =>
  value === '' || value === undefined ? null : value;


// ── Enum values (must match DB CHECK constraints in migration 012) ─────────────

export const FUEL_VALUES = ['petrol', 'diesel', 'hybrid', 'electric', 'lpg', 'cng', 'other'] as const;
export const TRANSMISSION_VALUES = ['manual', 'automatic', 'semi-automatic', 'cvt', 'other'] as const;
export const DOOR_VALUES = [2, 3, 4, 5] as const;

// ── Car form validation schema ────────────────────────────────────────────────

export const carFormSchema = z.object({
  // ── Core fields ──────────────────────────────────────────────────────────────
  title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title too long'),
  make: z.string().min(2, 'Make is required').max(50, 'Make too long'),
  model: z.preprocess(
    emptyToNull,
    z.string().max(100, 'Model too long').nullable().optional(),
  ),
  year: z
    .number()
    .int()
    .min(1950, 'Year must be 1950 or later')
    .max(new Date().getFullYear() + 1, 'Invalid year'),
  /** Mileage in km. Maps to cars.mileage column. */
  mileage: z.number().int().min(0, 'Mileage must be 0 or more').optional().nullable(),
  price: z.number().int().min(0, 'Price must be positive'),
  currency: z.string().default('BAM'),
  description: z.string().max(2000, 'Description too long').optional(),
  contact_name: z.string().min(2, 'Contact name is required').max(100, 'Name too long'),
  contact_phone: z.string().min(5, 'Phone number is required').max(20, 'Phone number too long'),
  city: z.string().min(2, 'City is required').max(100, 'City name too long'),

  // ── Catalog FK fields (migration 012) — optional, null-safe ──────────────────
  make_id: z.string().uuid().optional().nullable(),
  model_id: z.preprocess(
    emptyToNull,
    z.string().uuid().optional().nullable(),
  ),
  variant: z.preprocess(
    emptyToNull,
    z.string().max(100, 'Variant too long').nullable().optional(),
  ),
  variant_id: z.preprocess(
    emptyToNull,
    z.string().uuid().optional().nullable(),
  ),

  // ── Listing detail fields (migration 012) — optional for backward compat ─────
  fuel: z.enum(FUEL_VALUES).optional().nullable(),
  transmission: z.enum(TRANSMISSION_VALUES).optional().nullable(),
  engine_cc: z
    .number()
    .int()
    .min(1, 'Engine displacement must be greater than 0')
    .optional()
    .nullable(),
  power_kw: z
    .number()
    .int()
    .min(1, 'Power must be greater than 0')
    .optional()
    .nullable(),
  doors: z
    .union([z.literal(2), z.literal(3), z.literal(4), z.literal(5)])
    .optional()
    .nullable(),

  // ── Extended vehicle specs (migration 018_vehicle_spec_fields) ───────────────
  drivetrain: z.preprocess(emptyToNull, z.string().max(50).optional().nullable()),
  gear_count: z.preprocess(emptyToNull, z.string().max(20).optional().nullable()),
  door_count: z.preprocess(emptyToNull, z.string().max(20).optional().nullable()),
  ownership: z.preprocess(emptyToNull, z.string().max(50).optional().nullable()),
  seat_count: z.preprocess(emptyToNull, z.string().max(20).optional().nullable()),
  steering_side: z.preprocess(emptyToNull, z.string().max(20).optional().nullable()),
  damage_status: z.preprocess(emptyToNull, z.string().max(50).optional().nullable()),
  emission_standard: z.preprocess(emptyToNull, z.string().max(20).optional().nullable()),
  climate_type: z.preprocess(emptyToNull, z.string().max(30).optional().nullable()),
  exterior_color: z.preprocess(emptyToNull, z.string().max(30).optional().nullable()),
  body_type: z.preprocess(emptyToNull, z.string().max(30).optional().nullable()),
  equipment: z.array(z.string().max(100)).optional().default([]),
  safety: z.array(z.string().max(100)).optional().default([]),
});

export type CarFormInput = z.infer<typeof carFormSchema>;

// ── Image upload validation ───────────────────────────────────────────────────

export const imageUploadSchema = z.object({
  file: z.instanceof(File),
  carId: z.string().uuid(),
  sortOrder: z.number().int().min(0),
});

// ── Slug generation helper ────────────────────────────────────────────────────

export function generateSlug(make: string, model: string, id?: string): string {
  const baseSlug = `${make}-${model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (id) {
    // Add first 8 chars of UUID for uniqueness
    return `${baseSlug}-${id.substring(0, 8)}`;
  }

  return baseSlug;
}
