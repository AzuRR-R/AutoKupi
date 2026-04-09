/**
 * POST /api/admin/catalog/sync
 *
 * Batch-based, cursor-driven sync from NHTSA vPIC API into car_makes + car_models.
 *
 * Strategy (no timeout risk):
 *   - Each call processes ONE batch of makes (default 25).
 *   - Caller loops until `done: true` (see scripts/sync-catalog.ts helper).
 *   - Makes list is fetched once and cached in catalog_meta['vpic_makes_cache'].
 *   - Throttle: 300 ms between vPIC requests (~3 req/sec).
 *   - Retry: exponential backoff on 429 / 5xx (max 3 attempts).
 *
 * Request body (JSON):
 *   { cursor?: number, batchSize?: number, force?: boolean }
 *
 * Response:
 *   { cursor, nextCursor, done, makesUpserted, modelsUpserted, skipped, durationMs }
 *
 * Auth: requires authenticated Supabase session.
 * DB writes: use service role client (bypasses RLS).
 *
 * Source: NHTSA vPIC API — https://vpic.nhtsa.dot.gov/api/
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { toSlug } from '@/lib/db/catalog';

// ── Config ───────────────────────────────────────────────────────────────────

const VPIC_BASE = 'https://vpic.nhtsa.dot.gov/api/vehicles';
const THROTTLE_MS = 320;          // ~3 req/sec
const MAX_RETRIES = 3;
const CACHE_KEY = 'vpic_makes_cache';
const SYNCED_KEY = 'last_synced_at';

// ── Types ────────────────────────────────────────────────────────────────────

interface VpicMake {
  Make_ID: number;
  Make_Name: string;
}

interface VpicModel {
  Model_ID: number;
  Model_Name: string;
}

interface VpicResponse<T> {
  Count: number;
  Results: T[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch with retry + exponential backoff on 429 / 5xx.
 */
async function fetchWithRetry(url: string, attempt = 1): Promise<Response> {
  const res = await fetch(url, { cache: 'no-store' });

  if ((res.status === 429 || res.status >= 500) && attempt <= MAX_RETRIES) {
    const backoff = Math.pow(2, attempt) * 500; // 1s, 2s, 4s
    await sleep(backoff);
    return fetchWithRetry(url, attempt + 1);
  }

  return res;
}

/**
 * Fetch all car makes from vPIC (GetMakesForVehicleType/car).
 * Returns normalised array of { name, slug }.
 */
async function fetchAllMakes(): Promise<Array<{ name: string; slug: string }>> {
  const url = `${VPIC_BASE}/GetMakesForVehicleType/car?format=json`;
  const res = await fetchWithRetry(url);

  if (!res.ok) {
    throw new Error(`vPIC makes fetch failed: ${res.status}`);
  }

  const json = (await res.json()) as VpicResponse<VpicMake>;

  return (json.Results ?? [])
    .filter((m) => m.Make_Name && m.Make_Name.trim().length > 0)
    .map((m) => ({
      name: m.Make_Name.trim(),
      slug: toSlug(m.Make_Name),
    }))
    .filter((m) => m.slug.length > 0);
}

/**
 * Fetch models for a single make name from vPIC.
 */
async function fetchModelsForMake(
  makeName: string,
): Promise<Array<{ name: string; slug: string }>> {
  const encoded = encodeURIComponent(makeName);
  const url = `${VPIC_BASE}/GetModelsForMake/${encoded}?format=json`;
  const res = await fetchWithRetry(url);

  if (!res.ok) {
    return []; // skip on error, don't abort batch
  }

  const json = (await res.json()) as VpicResponse<VpicModel>;

  return (json.Results ?? [])
    .filter((m) => m.Model_Name && m.Model_Name.trim().length > 0)
    .map((m) => ({
      name: m.Model_Name.trim(),
      slug: toSlug(m.Model_Name),
    }))
    .filter((m) => m.slug.length > 0);
}

// ── Route handler ─────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  const start = Date.now();

  // ── Auth guard ──────────────────────────────────────────────────────────────
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // ── Parse body ──────────────────────────────────────────────────────────────
  let body: { cursor?: number; batchSize?: number; force?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    // empty body is fine — use defaults
  }

  const cursor = typeof body.cursor === 'number' ? body.cursor : 0;
  const batchSize = Math.min(typeof body.batchSize === 'number' ? body.batchSize : 25, 50);
  const force = body.force === true;

  // ── Service role client for writes ─────────────────────────────────────────
  const svc = createServiceClient();

  // ── Check last_synced_at (skip if synced within 1h and not forced) ──────────
  if (!force && cursor === 0) {
    const { data: meta } = await svc
      .from('catalog_meta')
      .select('value')
      .eq('key', SYNCED_KEY)
      .single();

    if (meta?.value) {
      const lastSync = new Date(meta.value).getTime();
      const oneHour = 60 * 60 * 1000;
      if (Date.now() - lastSync < oneHour) {
        return NextResponse.json({
          message: 'Catalog synced recently. Use force=true to override.',
          last_synced_at: meta.value,
          done: true,
          cursor: 0,
          nextCursor: 0,
          makesUpserted: 0,
          modelsUpserted: 0,
          skipped: 0,
          durationMs: Date.now() - start,
        });
      }
    }
  }

  // ── Load or fetch makes list ────────────────────────────────────────────────
  let allMakes: Array<{ name: string; slug: string }> = [];

  if (cursor === 0) {
    // First batch: always fetch fresh from vPIC and cache
    allMakes = await fetchAllMakes();

    // Cache in catalog_meta for subsequent batch calls
    await svc.from('catalog_meta').upsert(
      { key: CACHE_KEY, value: JSON.stringify(allMakes), updated_at: new Date().toISOString() },
      { onConflict: 'key' },
    );
  } else {
    // Subsequent batches: load from cache
    const { data: cached } = await svc
      .from('catalog_meta')
      .select('value')
      .eq('key', CACHE_KEY)
      .single();

    if (!cached?.value) {
      return NextResponse.json(
        { error: 'Makes cache not found. Start sync from cursor=0.' },
        { status: 400 },
      );
    }

    try {
      allMakes = JSON.parse(cached.value) as Array<{ name: string; slug: string }>;
    } catch {
      return NextResponse.json({ error: 'Makes cache corrupted.' }, { status: 500 });
    }
  }

  const totalMakes = allMakes.length;
  const batch = allMakes.slice(cursor, cursor + batchSize);
  const nextCursor = cursor + batch.length;
  const done = nextCursor >= totalMakes;

  let makesUpserted = 0;
  let modelsUpserted = 0;
  let skipped = 0;

  // ── Process batch ───────────────────────────────────────────────────────────
  for (const make of batch) {
    // 1) Upsert make
    const { data: makeRow, error: makeErr } = await svc
      .from('car_makes')
      .upsert(
        { name: make.name, slug: make.slug, source: 'vpic' },
        { onConflict: 'name', ignoreDuplicates: false },
      )
      .select('id')
      .single();

    if (makeErr || !makeRow) {
      console.error(`[catalog sync] make upsert failed for "${make.name}":`, makeErr?.message);
      skipped++;
      continue;
    }

    makesUpserted++;

    // 2) Throttle before model fetch
    await sleep(THROTTLE_MS);

    // 3) Fetch models for this make
    const models = await fetchModelsForMake(make.name);

    if (models.length === 0) {
      continue;
    }

    // 4) Batch upsert models
    const modelRows = models.map((m) => ({
      make_id: makeRow.id,
      name: m.name,
      slug: m.slug,
      source: 'vpic',
    }));

    // Upsert in chunks of 100 to avoid payload limits
    const CHUNK = 100;
    for (let i = 0; i < modelRows.length; i += CHUNK) {
      const chunk = modelRows.slice(i, i + CHUNK);
      const { error: modErr } = await svc
        .from('car_models')
        .upsert(chunk, { onConflict: 'make_id,name', ignoreDuplicates: false });

      if (modErr) {
        console.error(`[catalog sync] models upsert error for "${make.name}":`, modErr.message);
      } else {
        modelsUpserted += chunk.length;
      }
    }
  }

  // ── Update last_synced_at when done ─────────────────────────────────────────
  if (done) {
    await svc.from('catalog_meta').upsert(
      { key: SYNCED_KEY, value: new Date().toISOString(), updated_at: new Date().toISOString() },
      { onConflict: 'key' },
    );

    // Clean up makes cache
    await svc.from('catalog_meta').delete().eq('key', CACHE_KEY);
  }

  const durationMs = Date.now() - start;

  console.log(
    `[catalog sync] cursor=${cursor} batch=${batch.length}/${totalMakes} ` +
      `makes=${makesUpserted} models=${modelsUpserted} skipped=${skipped} ` +
      `done=${done} ${durationMs}ms`,
  );

  return NextResponse.json({
    cursor,
    nextCursor: done ? null : nextCursor,
    done,
    totalMakes,
    batchProcessed: batch.length,
    makesUpserted,
    modelsUpserted,
    skipped,
    durationMs,
  });
}
