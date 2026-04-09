'use server';

import type { CarFuel, CarTransmission } from '@/types/database';

export type VinDecodedPatch = Partial<{
  make: string;
  model: string;
  year: number;
  fuel: CarFuel;
  body_type: string;
  engine_cc: number;
  transmission: CarTransmission;
  door_count: string;
  drivetrain: string;
}>;

export type DecodeVinResult =
  | { success: true; data: VinDecodedPatch }
  | { success: false; error: string };

interface NhtsaDecodeItem {
  Variable: string;
  Value: string | null;
}

interface NhtsaDecodeResponse {
  Results?: NhtsaDecodeItem[];
}

const isNonEmpty = (value: string | null | undefined): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const normalize = (value: string | null | undefined) => (value ?? '').trim();

function toLookup(results: NhtsaDecodeItem[]): Record<string, string> {
  const lookup: Record<string, string> = {};
  for (const row of results) {
    const key = normalize(row.Variable);
    const val = normalize(row.Value);
    if (!key || !val) continue;
    lookup[key] = val;
  }
  return lookup;
}

function mapFuelType(rawFuel: string): CarFuel | null {
  const v = rawFuel.toLowerCase();
  if (v.includes('gasoline')) return 'petrol';
  if (v.includes('diesel')) return 'diesel';
  if (v.includes('electric')) return 'electric';
  if (v.includes('hybrid')) return 'hybrid';
  return null;
}

function mapBodyType(rawBody: string): string | null {
  const v = rawBody.toLowerCase();

  if (v.includes('sedan')) return 'Limuzina';
  if (v.includes('suv') || v.includes('mpv')) return 'SUV';
  if (v.includes('hatchback')) return 'Hatchback';
  if (v.includes('coupe')) return 'Coupe';
  if (v.includes('wagon')) return 'Karavan';
  if (v.includes('van')) return 'Van';

  return null;
}

function mapTransmission(rawTransmission: string): CarTransmission | null {
  const v = rawTransmission.toLowerCase();
  if (v.includes('automatic')) return 'automatic';
  if (v.includes('manual')) return 'manual';
  return null;
}

function mapDrivetrain(rawDriveType: string): string | null {
  const v = rawDriveType.toLowerCase().replace(/\s+/g, '');
  if (v.includes('fwd')) return 'Prednji';
  if (v.includes('rwd')) return 'Zadnji';
  if (v.includes('awd') || v.includes('4wd')) return '4x4';
  return null;
}

function mapDoorCount(rawDoors: string): string | null {
  const match = rawDoors.match(/\d+/);
  if (!match) return null;
  return match[0];
}

export async function decodeVinAction(vinInput: string): Promise<DecodeVinResult> {
  const vin = vinInput.trim().toUpperCase();

  if (vin.length !== 17) {
    return { success: false, error: 'VIN mora imati tačno 17 karaktera.' };
  }

  const url = `https://vpic.nhtsa.dot.gov/api/vehicles/decodevin/${encodeURIComponent(vin)}?format=json`;

  try {
    const res = await fetch(url, {
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      return { success: false, error: 'Greška pri pozivu VIN servisa.' };
    }

    const json = (await res.json()) as NhtsaDecodeResponse;
    const results = Array.isArray(json.Results) ? json.Results : [];

    if (results.length === 0) {
      return { success: false, error: 'Nema podataka za uneseni VIN.' };
    }

    const lookup = toLookup(results);

    const errorCode = lookup['Error Code'];
    if (isNonEmpty(errorCode) && errorCode !== '0') {
      const errorText = lookup['Error Text'];
      return {
        success: false,
        error: isNonEmpty(errorText) ? errorText : 'Neuspješno dekodiranje VIN-a.',
      };
    }

    const patch: VinDecodedPatch = {};

    const make = lookup['Make'];
    if (isNonEmpty(make)) patch.make = make;

    const model = lookup['Model'];
    if (isNonEmpty(model)) patch.model = model;

    const modelYear = lookup['Model Year'];
    if (isNonEmpty(modelYear)) {
      const year = Number(modelYear);
      if (Number.isFinite(year) && year > 0) patch.year = year;
    }

    const rawFuel = lookup['Fuel Type - Primary'];
    if (isNonEmpty(rawFuel)) {
      const fuel = mapFuelType(rawFuel);
      if (fuel) patch.fuel = fuel;
    }

    const rawBody = lookup['Body Class'];
    if (isNonEmpty(rawBody)) {
      const body = mapBodyType(rawBody);
      if (body) patch.body_type = body;
    }

    const displacementCc = lookup['Displacement (CC)'];
    if (isNonEmpty(displacementCc)) {
      const cc = Math.round(Number(displacementCc));
      if (Number.isFinite(cc) && cc > 0) patch.engine_cc = cc;
    }

    const rawTransmission = lookup['Transmission Style'];
    if (isNonEmpty(rawTransmission)) {
      const transmission = mapTransmission(rawTransmission);
      if (transmission) patch.transmission = transmission;
    }

    const rawDoors = lookup['Doors'];
    if (isNonEmpty(rawDoors)) {
      const doors = mapDoorCount(rawDoors);
      if (doors) patch.door_count = doors;
    }

    const rawDrive = lookup['Drive Type'];
    if (isNonEmpty(rawDrive)) {
      const drivetrain = mapDrivetrain(rawDrive);
      if (drivetrain) patch.drivetrain = drivetrain;
    }

    return { success: true, data: patch };
  } catch {
    return { success: false, error: 'Neočekivana greška pri dekodiranju VIN-a.' };
  }
}
