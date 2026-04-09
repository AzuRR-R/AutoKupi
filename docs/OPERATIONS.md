# Operations Guide — AutoPlac / OLX2

Covers cron jobs, API endpoints, health checks, monitoring, and troubleshooting for the running application.

---

## Table of Contents

1. [API Endpoints Reference](#1-api-endpoints-reference)
2. [Cron Jobs](#2-cron-jobs)
3. [Health Check](#3-health-check)
4. [Social Publishing Flow](#4-social-publishing-flow)
5. [Admin Panel](#5-admin-panel)
6. [Monitoring & Logs](#6-monitoring--logs)
7. [Troubleshooting](#7-troubleshooting)
8. [Sanity Checks](#8-sanity-checks)

---

## 1. API Endpoints Reference

### Public Routes
| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Marketplace homepage |
| GET | `/cars/[slug]` | Car detail page |
| GET | `/sign-in` | Sign-in page |
| GET | `/sign-up` | Sign-up page |
| GET | `/my` | User's own listings (auth required) |
| GET | `/post` | Post ad wizard (auth required) |
| GET | `/messages` | Messaging inbox (auth required) |

### Admin Routes (auth required)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin` | Admin dashboard |
| GET | `/admin/cars/[id]` | Car detail (admin view) |
| GET | `/admin/cars/[id]/edit` | Edit car listing |
| GET | `/admin/cars/new` | Create new car (admin) |
| GET | `/admin/integrations/instagram` | Instagram integration management |

### API Routes
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check endpoint |
| POST | `/api/phone/send` | Send phone verification SMS |
| POST | `/api/phone/verify` | Verify phone code |
| GET | `/api/meta/instagram/connect` | Start Instagram OAuth flow |
| GET | `/api/meta/instagram/callback` | Instagram OAuth callback |
| GET | `/api/meta/facebook/connect` | Start Facebook OAuth flow |
| GET | `/api/meta/facebook/callback` | Facebook OAuth callback |
| GET/POST | `/api/cron/instagram-publish` | Instagram publish cron (see §2) |
| GET | `/api/admin/facebook/debug` | Facebook connection debug (admin) |

---

## 2. Cron Jobs

### Instagram Publish Cron

**Endpoint:** `GET /api/cron/instagram-publish`

**Purpose:** Picks up queued Instagram publish jobs, publishes them, and cleans up stale processing jobs.

**Authorization:** Requires `Authorization: Bearer <CRON_SECRET>` header (set `CRON_SECRET` env var).

**Recommended schedule:** Every 5 minutes.

**Vercel Cron (`vercel.json`):**
```json
{
  "crons": [
    {
      "path": "/api/cron/instagram-publish",
      "schedule": "*/5 * * * *"
    }
  ]
}
```

**Manual trigger (development):**
```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  http://localhost:3000/api/cron/instagram-publish
```

**What it does:**
1. Marks stale `processing` jobs as `failed` (jobs stuck >10 min)
2. Picks the next `queued` Instagram job
3. Calls `publishInstagramNow()` — downloads image, uploads to IG, publishes reel
4. Updates job status to `published` or `failed`
5. Returns job result as JSON

**Stages logged:** `started` → `image_downloaded` → `ig_uploaded` → `published` / `failed`

---

## 3. Health Check

**Endpoint:** `GET /api/health`

**Response (healthy):**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Use for:**
- Uptime monitoring (UptimeRobot, BetterStack, etc.)
- Load balancer health probes
- Docker/Kubernetes liveness checks

**Example monitoring config (UptimeRobot):**
- URL: `https://your-domain.com/api/health`
- Interval: 5 minutes
- Alert on non-200 response

---

## 4. Social Publishing Flow

### Facebook Autopost (triggered on car publish)

1. User publishes car via `/post` wizard → `createUserCar` action runs
2. Car is saved to DB with status `published`
3. `postCarToFacebookPage()` is called asynchronously (non-blocking)
4. Facebook Graph API posts to Page feed: `POST /{PAGE_ID}/feed`
5. FB post ID is logged server-side
6. User sees success page regardless of FB result

**Post format:**
```
🚗 {Make} {Model} {Year}
🛣️ {Mileage} km
💰 {Price} KM
📍 {City}

🔗 Pogledajte oglas: https://your-domain.com/cars/{slug}
```

**Error handling:** If Facebook API fails, the error is logged but the car publish succeeds.

**Disable autopost:** Set `FACEBOOK_AUTOPOST_ENABLED=false` in `.env.local`.

### Instagram Publish (admin-triggered)

1. Admin clicks "Publish to Instagram" on a car
2. `publishInstagramNow()` runs immediately (Phase 4: direct publish; cron is fallback)
3. Car cover image is downloaded and uploaded to Instagram
4. A Reel is published via Meta Graph API
5. Job status updated in `instagram_jobs` table

---

## 5. Admin Panel

Access at `/admin` (requires authenticated admin user).

### Dashboard Features
- Total cars count, published count, with-video count
- Searchable/filterable cars table (by make, model, city, status)
- Sort by date or price
- Quick actions: View, Edit, Public link, Delete

### Car Status Values
| Status | Meaning |
|--------|---------|
| `draft` | Created, not yet published |
| `ready` | Ready to publish |
| `published` | Live on site |
| `failed` | Publish attempt failed |

### Instagram Job Status Values
| Status | Meaning |
|--------|---------|
| `queued` | Waiting to be processed by cron |
| `processing` | Currently being processed |
| `published` | Successfully published to Instagram |
| `failed` | Failed after all retries |

---

## 6. Monitoring & Logs

### Server Logs to Watch

```
[Facebook] Post created successfully: {post_id}    # FB autopost worked
[Facebook] API error: {error}                       # FB autopost failed
[Instagram] Publishing job {id}...                  # IG job started
[Instagram] Published successfully: {media_id}      # IG job succeeded
[Instagram] Failed: {error}                         # IG job failed
```

### Supabase Dashboard Logs
- **Auth logs**: Supabase Dashboard → Logs → Auth
- **DB query logs**: Supabase Dashboard → Logs → Postgres
- **Storage logs**: Supabase Dashboard → Logs → Storage

### Key Database Tables to Monitor
```sql
-- Check recent publish jobs
SELECT * FROM instagram_jobs ORDER BY created_at DESC LIMIT 20;

-- Check stale processing jobs (>10 min = stuck)
SELECT * FROM instagram_jobs
WHERE status = 'processing'
  AND updated_at < NOW() - INTERVAL '10 minutes';

-- Check storage usage
SELECT bucket_id, COUNT(*) as files,
  SUM((metadata->>'size')::bigint)/1024/1024 AS total_mb
FROM storage.objects
GROUP BY bucket_id;
```

---

## 7. Troubleshooting

### Facebook Posts Not Appearing

1. Check `FACEBOOK_AUTOPOST_ENABLED=true` in `.env.local`
2. Verify `FACEBOOK_PAGE_ID` and `FACEBOOK_PAGE_ACCESS_TOKEN` are correct
3. Check token permissions: `pages_manage_posts`, `pages_read_engagement`
4. Test token in [Graph API Explorer](https://developers.facebook.com/tools/debug/accesstoken/)
5. Check server logs for `[Facebook]` lines
6. Token may be expired → regenerate (tokens last 60 days)

### Instagram Publish Stuck in `processing`

```sql
-- Manually reset stuck jobs
UPDATE instagram_jobs
SET status = 'queued', updated_at = NOW()
WHERE status = 'processing'
  AND updated_at < NOW() - INTERVAL '10 minutes';
```

### Video Generation Fails

1. Verify FFmpeg is installed: `ffmpeg -version`
2. Check `FFMPEG_PATH` env var points to correct binary
3. Check disk space: `df -h`
4. Check server logs for `FFmpeg stderr:` lines
5. Ensure car has at least one image uploaded

### Images Not Loading

1. Verify `car-images` Supabase bucket is public
2. Check bucket policies allow public SELECT
3. Verify image URL format: `https://{ref}.supabase.co/storage/v1/object/public/car-images/{path}`
4. Check CORS settings in Supabase Storage

### Auth / Session Issues

See [`docs/AUTHENTICATION_GUIDE.md`](AUTHENTICATION_GUIDE.md) for full auth troubleshooting.

### Database Errors

- `relation does not exist` → Run missing migrations (see [`docs/SETUP.md`](SETUP.md) §4)
- `new row violates row-level security` → Check RLS policies for the affected table
- `duplicate key value` → Expected for idempotent operations (safe to ignore)

---

## 9. Car Catalog — Verification & Operations

> **Migration:** `db/migrations/009_car_catalog.sql`
> **Source:** NHTSA vPIC API (server-side only, never exposed in UI)
> **TypeScript check:** `npx tsc --noEmit` → ✅ 0 errors (verified)

---

### 9.1 Step 1 — Run Migration in Supabase SQL Editor

Paste the full contents of `db/migrations/009_car_catalog.sql` into the Supabase SQL Editor and execute.

**Verify tables exist:**
```sql
-- Should return 6 rows
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'car_makes', 'car_models', 'car_model_groups',
    'car_model_variants', 'catalog_suggestions', 'catalog_meta'
  )
ORDER BY table_name;
```

**Verify RLS is enabled:**
```sql
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'car_makes', 'car_models', 'car_model_groups',
    'car_model_variants', 'catalog_suggestions', 'catalog_meta'
  )
ORDER BY tablename;
-- Expected: rowsecurity = true for all 6 tables
```

**Verify indexes:**
```sql
SELECT indexname, tablename
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('car_makes','car_models','car_model_groups','car_model_variants')
ORDER BY tablename, indexname;
-- Expected: idx_car_makes_slug, idx_car_makes_name,
--           idx_car_models_make_id, idx_car_models_slug, idx_car_models_name,
--           idx_car_model_groups_make_id, idx_car_model_groups_slug,
--           idx_car_model_variants_make_id, idx_car_model_variants_group_id, etc.
```

**Verify counts (all zero before sync):**
```sql
SELECT 'car_makes' AS tbl, COUNT(*) FROM car_makes
UNION ALL
SELECT 'car_models', COUNT(*) FROM car_models
UNION ALL
SELECT 'catalog_suggestions', COUNT(*) FROM catalog_suggestions
UNION ALL
SELECT 'catalog_meta', COUNT(*) FROM catalog_meta;
```

---

### 9.2 Step 2 — Populate Catalog (Choose One Method)

#### Option A: CLI Script (Recommended for first full sync)

Requires env vars. Run from project root:

```bash
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_REF.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" \
npx tsx scripts/sync-catalog.ts
```

Optional flags:
```bash
# Force re-sync even if synced within last hour
npx tsx scripts/sync-catalog.ts --force

# Smaller batches (default 25)
npx tsx scripts/sync-catalog.ts --batch-size=10
```

**Expected output:**
```
🚗  Car Catalog Sync — NHTSA vPIC
   batchSize=25  force=false

📡  Fetching makes from vPIC...
   Found 612 car makes

   Batch 1/25 (makes 1–25)... makes=25 models=187 skipped=0
   Batch 2/25 (makes 26–50)... makes=25 models=203 skipped=0
   ...
   Batch 25/25 (makes 601–612)... makes=12 models=89 skipped=0

✅  Sync complete!
   Makes upserted : 612
   Models upserted: ~8000
   Skipped        : 0
   Duration       : ~210s
```

#### Option B: Admin Endpoint (Batch loop while server is running)

Must be logged in as an authenticated user. Loop until `done: true`.

**First batch (cursor=0):**
```bash
curl -s -X POST http://localhost:3000/api/admin/catalog/sync \
  -H "Content-Type: application/json" \
  -H "Cookie: YOUR_SESSION_COOKIE" \
  -d '{"cursor": 0, "batchSize": 25}' | jq .
```

**Expected response:**
```json
{
  "cursor": 0,
  "nextCursor": 25,
  "done": false,
  "totalMakes": 612,
  "batchProcessed": 25,
  "makesUpserted": 25,
  "modelsUpserted": 187,
  "skipped": 0,
  "durationMs": 8420
}
```

**Continue with nextCursor until done=true:**
```bash
# Replace 25 with the nextCursor from previous response
curl -s -X POST http://localhost:3000/api/admin/catalog/sync \
  -H "Content-Type: application/json" \
  -H "Cookie: YOUR_SESSION_COOKIE" \
  -d '{"cursor": 25, "batchSize": 25}' | jq .
```

**Force re-sync (ignore 1h cooldown):**
```bash
curl -s -X POST http://localhost:3000/api/admin/catalog/sync \
  -H "Content-Type: application/json" \
  -H "Cookie: YOUR_SESSION_COOKIE" \
  -d '{"cursor": 0, "batchSize": 25, "force": true}' | jq .
```

**Verify sync completed:**
```sql
SELECT key, value, updated_at FROM catalog_meta;
-- Expected: key='last_synced_at', value='2024-...' (ISO timestamp)
```

---

### 9.3 Step 3 — Verify Read API Endpoints

Start dev server: `npm run dev`

**GET /api/catalog/makes — all makes:**
```bash
curl -s http://localhost:3000/api/catalog/makes | jq '.makes | length'
# Expected: ~600 (number of car makes)

curl -s http://localhost:3000/api/catalog/makes | jq '.makes[0]'
# Expected: { "id": "uuid", "name": "Acura", "slug": "acura" }
```

**GET /api/catalog/makes?q= — search:**
```bash
curl -s "http://localhost:3000/api/catalog/makes?q=bmw" | jq .
# Expected: { "makes": [{ "id": "...", "name": "BMW", "slug": "bmw" }] }

curl -s "http://localhost:3000/api/catalog/makes?q=mercedes" | jq .
# Expected: makes array containing "Mercedes-Benz"
```

**GET /api/catalog/models?makeSlug= — models for make:**
```bash
curl -s "http://localhost:3000/api/catalog/models?makeSlug=bmw" | jq '.models | length'
# Expected: >10 (BMW has many models)

curl -s "http://localhost:3000/api/catalog/models?makeSlug=bmw" | jq '.models[0:3]'
# Expected: array of { id, name, slug, make_id }

# Edge case: unknown make → empty array
curl -s "http://localhost:3000/api/catalog/models?makeSlug=nonexistent" | jq .
# Expected: { "models": [] }

# Edge case: no makeSlug → empty array
curl -s "http://localhost:3000/api/catalog/models" | jq .
# Expected: { "models": [] }
```

**GET /api/catalog/groups?makeSlug= — model groups:**
```bash
curl -s "http://localhost:3000/api/catalog/groups?makeSlug=bmw" | jq .
# Expected: { "groups": [] }  ← empty until manually populated via admin
```

**GET /api/catalog/variants?makeSlug= — variants:**
```bash
curl -s "http://localhost:3000/api/catalog/variants?makeSlug=bmw" | jq .
# Expected: { "variants": [] }  ← empty until manually added via admin
```

**Performance check (should be <200ms):**
```bash
time curl -s "http://localhost:3000/api/catalog/makes" > /dev/null
# Expected: real < 0m0.200s

time curl -s "http://localhost:3000/api/catalog/models?makeSlug=bmw" > /dev/null
# Expected: real < 0m0.200s
```

---

### 9.4 Step 4 — UI Verification

#### Post Form (`/post`)

1. Navigate to `http://localhost:3000/post`
2. Sign in if prompted
3. On Step 1 (Osnovni podaci):
   - **Make select** should load all makes from DB (not hardcoded list)
   - If catalog is empty: select shows "Učitavanje..." then "Odaberite marku"
   - Select "BMW" → **Model select** becomes enabled and loads BMW models
   - Select a model (e.g. "3 Series") → title auto-generates "BMW 3 Series {year}"
   - Select "— Nema na listi —" → amber suggestion box appears
   - Type "320d" → click "Potvrdi" → model value set to "320d", suggestion submitted
   - Posting should NOT be blocked — proceed to Step 2 normally

#### Filter Sidebar (Marketplace `/`)

1. Navigate to `http://localhost:3000`
2. Open filter sidebar (desktop: always visible; mobile: click filter button)
3. **Make select** loads from DB
4. Select "Audi" → **Model select** enables and loads Audi models
5. Select a model → click "Primijeni filtere"
6. URL should update: `/?make=Audi&makeSlug=audi&model=A4`
7. Click "Očisti filtere" → make/model reset to empty

#### Verify Suggestion in DB

After submitting "Nema na listi" suggestion:
```sql
SELECT * FROM catalog_suggestions ORDER BY created_at DESC LIMIT 5;
-- Expected: row with make_name, model_name, status='pending'
```

---

### 9.5 Ongoing Operations

**Re-sync catalog (monthly recommended):**
```bash
# Force re-sync to pick up new makes/models from vPIC
NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
npx tsx scripts/sync-catalog.ts --force
```

**Review pending suggestions:**
```sql
SELECT id, make_name, model_name, variant_name, created_at
FROM catalog_suggestions
WHERE status = 'pending'
ORDER BY created_at DESC;

-- Approve a suggestion (creates variant manually):
UPDATE catalog_suggestions SET status = 'approved' WHERE id = 'uuid';
```

**Add a manual variant (e.g. BMW 320d):**
```sql
-- 1. Get make_id
SELECT id FROM car_makes WHERE slug = 'bmw';

-- 2. Insert variant
INSERT INTO car_model_variants (make_id, name, slug, source, status)
VALUES ('BMW_UUID_HERE', '320d', '320d', 'manual', 'approved');
```

**Check catalog health:**
```sql
SELECT
  (SELECT COUNT(*) FROM car_makes) AS makes,
  (SELECT COUNT(*) FROM car_models) AS models,
  (SELECT COUNT(*) FROM car_model_variants WHERE status='approved') AS variants,
  (SELECT COUNT(*) FROM catalog_suggestions WHERE status='pending') AS pending_suggestions,
  (SELECT value FROM catalog_meta WHERE key='last_synced_at') AS last_synced_at;
```

---

### 9.6 Production Notes

- **Batch sync is mandatory** — never run a single request that syncs all ~600 makes at once (timeout risk). Always use cursor-based batching.
- **Idempotent** — re-running sync is safe; uses `ON CONFLICT DO UPDATE` for both makes and models.
- **Throttle** — 320ms between vPIC requests (~3 req/sec). Do not remove this.
- **Future improvement:** Add an "Admin → Catalog → Sync next batch" button in the admin panel to trigger batches from the UI without needing curl. (Not implemented in this phase.)
- **cars.make / cars.model remain TEXT** — existing listings are not affected. The catalog is additive only.

---

## 8. Sanity Checks

### TypeScript Check

Run: `npx tsc --noEmit`

**Result:** ✅ Passes with 0 errors.
*(Verified during documentation cleanup — no runtime code was modified.)*

### Dev Server Start

Run: `npm run dev`

**Result:**
```
▲ Next.js 15.5.10
- Local:        http://localhost:3000
- Network:      http://192.168.0.35:3000
- Environments: .env.local

✓ Starting...
✓ Ready in 1601ms
```
✅ Server starts successfully. No configuration files were touched during the documentation cleanup.

---

*Last updated during documentation consolidation. No runtime code was modified.*
