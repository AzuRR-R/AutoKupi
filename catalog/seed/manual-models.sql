-- ─────────────────────────────────────────────────────────────────────────────
-- catalog/seed/manual-models.sql
--
-- [SUGGESTED] Manual model groups for makes that have zero model groups.
--
-- ⚠️  DO NOT execute this file blindly.
--     STEP 1: Run the analysis query below to confirm which makes truly have
--             zero active model groups in YOUR database.
--     STEP 2: Review the SUGGESTED entries and remove any that already exist
--             or that you do not want to add.
--     STEP 3: Execute in Supabase SQL Editor (service role or admin).
--
-- Safe to re-run: ON CONFLICT (make_id, name) DO NOTHING
-- Source: 'manual' (hand-curated, real-world models)
-- is_active: true  (required for groups to appear in UI via getModels())
-- sort_order: increments of 10 (lower = first in UI)
--
-- Slug generation rules applied:
--   - lowercase
--   - spaces → hyphens
--   - remove special characters (keep a-z, 0-9, hyphens)
--   - unique per make (constraint is on make_id + name, not slug alone)
--
-- Verified make slugs sourced from:
--   db/migrations/017_catalog_makes_whitelist.sql
--   db/migrations/018_manual_makes_sync.sql
--   lib/catalog/allowlist.ts
--
-- Makes already seeded (EXCLUDED from this file — do not re-seed):
--   bmw, audi, mercedes-benz, volkswagen, toyota, skoda
-- ─────────────────────────────────────────────────────────────────────────────

-- ─────────────────────────────────────────────────────────────────────────────
-- PHASE 1 — ANALYSIS QUERY (run this first, read-only)
-- ─────────────────────────────────────────────────────────────────────────────
-- Run this in Supabase SQL Editor BEFORE applying any inserts:
--
-- SELECT
--   m.id,
--   m.name,
--   m.slug,
--   COUNT(g.id) AS active_group_count
-- FROM car_makes m
-- LEFT JOIN car_model_groups g
--   ON g.make_id = m.id
--   AND g.is_active = true
-- WHERE m.is_visible = true
-- GROUP BY m.id, m.name, m.slug
-- HAVING COUNT(g.id) = 0
-- ORDER BY m.name;
-- ─────────────────────────────────────────────────────────────────────────────

-- ─────────────────────────────────────────────────────────────────────────────
-- PHASE 2 — SAFE INSERT TEMPLATE (reusable pattern)
-- ─────────────────────────────────────────────────────────────────────────────
-- To add a single model group for any make:
--
-- INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
-- SELECT m.id, '<MODEL_NAME>', '<model-slug>', true, <SORT_ORDER>, 'manual'
-- FROM car_makes m
-- WHERE m.slug = '<make-slug>'
--   AND m.is_visible = true
-- ON CONFLICT (make_id, name) DO NOTHING;
--
-- To add multiple model groups for one make efficiently:
--
-- INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
-- SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
-- FROM car_makes m
-- CROSS JOIN (VALUES
--   ('Model A', 'model-a', 10),
--   ('Model B', 'model-b', 20)
-- ) AS v(name, slug, sort_order)
-- WHERE m.slug = '<make-slug>'
--   AND m.is_visible = true
-- ON CONFLICT (make_id, name) DO NOTHING;
--
-- Unique constraint: UNIQUE (make_id, name)  → ON CONFLICT (make_id, name) DO NOTHING
-- ─────────────────────────────────────────────────────────────────────────────


-- ═════════════════════════════════════════════════════════════════════════════
-- PRIORITY 1 — MAINSTREAM EU / BiH MAKES
-- ═════════════════════════════════════════════════════════════════════════════

-- ── Make: Alfa Romeo (slug: alfa-romeo) ──────────────────────────────────────
-- [SUGGESTED] Common Alfa Romeo models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('147',        '147',        10),
  ('156',        '156',        20),
  ('159',        '159',        30),
  ('Brera',      'brera',      40),
  ('Giulia',     'giulia',     50),
  ('Giulietta',  'giulietta',  60),
  ('GTV',        'gtv',        70),
  ('MiTo',       'mito',       80),
  ('Spider',     'spider',     90),
  ('Stelvio',    'stelvio',   100),
  ('Tonale',     'tonale',    110)
) AS v(name, slug, sort_order)
WHERE m.slug = 'alfa-romeo'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Citroen (slug: citroen) ────────────────────────────────────────────
-- [SUGGESTED] Common Citroen models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Berlingo',     'berlingo',      10),
  ('C1',           'c1',            20),
  ('C2',           'c2',            30),
  ('C3',           'c3',            40),
  ('C3 Aircross',  'c3-aircross',   50),
  ('C4',           'c4',            60),
  ('C4 Cactus',    'c4-cactus',     70),
  ('C5',           'c5',            80),
  ('C5 Aircross',  'c5-aircross',   90),
  ('C-Elysee',     'c-elysee',     100),
  ('Dispatch',     'dispatch',     110),
  ('Jumper',       'jumper',       120),
  ('Picasso',      'picasso',      130),
  ('SpaceTourer',  'spacetourer',  140)
) AS v(name, slug, sort_order)
WHERE m.slug = 'citroen'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Cupra (slug: cupra) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Cupra models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Ateca',      'ateca',      10),
  ('Born',       'born',       20),
  ('Formentor',  'formentor',  30),
  ('Leon',       'leon',       40),
  ('Tavascan',   'tavascan',   50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'cupra'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Fiat (slug: fiat) ───────────────────────────────────────────────────
-- [SUGGESTED] Common Fiat models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('500',          '500',          10),
  ('500L',         '500l',         20),
  ('500X',         '500x',         30),
  ('Bravo',        'bravo',        40),
  ('Doblo',        'doblo',        50),
  ('Ducato',       'ducato',       60),
  ('Freemont',     'freemont',     70),
  ('Grande Punto', 'grande-punto', 80),
  ('Panda',        'panda',        90),
  ('Punto',        'punto',       100),
  ('Stilo',        'stilo',       110),
  ('Tipo',         'tipo',        120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'fiat'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Ford (slug: ford) ───────────────────────────────────────────────────
-- [SUGGESTED] Common Ford models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('EcoSport',  'ecosport',  10),
  ('Explorer',  'explorer',  20),
  ('Fiesta',    'fiesta',    30),
  ('Focus',     'focus',     40),
  ('Galaxy',    'galaxy',    50),
  ('Kuga',      'kuga',      60),
  ('Mondeo',    'mondeo',    70),
  ('Mustang',   'mustang',   80),
  ('Puma',      'puma',      90),
  ('Ranger',    'ranger',   100),
  ('S-Max',     's-max',    110),
  ('Transit',   'transit',  120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'ford'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Honda (slug: honda) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Honda models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Accord',  'accord',  10),
  ('Civic',   'civic',   20),
  ('CR-V',    'cr-v',    30),
  ('FR-V',    'fr-v',    40),
  ('HR-V',    'hr-v',    50),
  ('Jazz',    'jazz',    60),
  ('Legend',  'legend',  70),
  ('NSX',     'nsx',     80),
  ('Pilot',   'pilot',   90)
) AS v(name, slug, sort_order)
WHERE m.slug = 'honda'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Hyundai (slug: hyundai) ─────────────────────────────────────────────
-- [SUGGESTED] Common Hyundai models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('i10',       'i10',        10),
  ('i20',       'i20',        20),
  ('i30',       'i30',        30),
  ('i40',       'i40',        40),
  ('Ioniq',     'ioniq',      50),
  ('Ioniq 5',   'ioniq-5',    60),
  ('Ioniq 6',   'ioniq-6',    70),
  ('ix35',      'ix35',       80),
  ('ix55',      'ix55',       90),
  ('Kona',      'kona',      100),
  ('Santa Fe',  'santa-fe',  110),
  ('Tucson',    'tucson',    120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'hyundai'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Jeep (slug: jeep) ───────────────────────────────────────────────────
-- [SUGGESTED] Common Jeep models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Cherokee',       'cherokee',        10),
  ('Commander',      'commander',       20),
  ('Compass',        'compass',         30),
  ('Grand Cherokee', 'grand-cherokee',  40),
  ('Renegade',       'renegade',        50),
  ('Wrangler',       'wrangler',        60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'jeep'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Kia (slug: kia) ─────────────────────────────────────────────────────
-- [SUGGESTED] Common Kia models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Ceed',      'ceed',      10),
  ('EV6',       'ev6',       20),
  ('Niro',      'niro',      30),
  ('Picanto',   'picanto',   40),
  ('Rio',       'rio',       50),
  ('Sorento',   'sorento',   60),
  ('Sportage',  'sportage',  70),
  ('Stinger',   'stinger',   80),
  ('Stonic',    'stonic',    90)
) AS v(name, slug, sort_order)
WHERE m.slug = 'kia'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Mazda (slug: mazda) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Mazda models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('CX-3',    'cx-3',    10),
  ('CX-30',   'cx-30',   20),
  ('CX-5',    'cx-5',    30),
  ('CX-60',   'cx-60',   40),
  ('Mazda2',  'mazda2',  50),
  ('Mazda3',  'mazda3',  60),
  ('Mazda6',  'mazda6',  70),
  ('MX-5',    'mx-5',    80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mazda'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Mitsubishi (slug: mitsubishi) ───────────────────────────────────────
-- [SUGGESTED] Common Mitsubishi models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('ASX',           'asx',           10),
  ('Colt',          'colt',          20),
  ('Eclipse Cross', 'eclipse-cross', 30),
  ('L200',          'l200',          40),
  ('Lancer',        'lancer',        50),
  ('Outlander',     'outlander',     60),
  ('Pajero',        'pajero',        70),
  ('Space Star',    'space-star',    80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mitsubishi'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Nissan (slug: nissan) ───────────────────────────────────────────────
-- [SUGGESTED] Common Nissan models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Juke',       'juke',       10),
  ('Leaf',       'leaf',       20),
  ('Micra',      'micra',      30),
  ('Murano',     'murano',     40),
  ('Navara',     'navara',     50),
  ('Note',       'note',       60),
  ('Pathfinder', 'pathfinder', 70),
  ('Qashqai',    'qashqai',    80),
  ('X-Trail',    'x-trail',    90)
) AS v(name, slug, sort_order)
WHERE m.slug = 'nissan'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Opel (slug: opel) ───────────────────────────────────────────────────
-- [SUGGESTED] Common Opel models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Antara',    'antara',    10),
  ('Astra',     'astra',     20),
  ('Corsa',     'corsa',     30),
  ('Crossland', 'crossland', 40),
  ('Grandland', 'grandland', 50),
  ('Insignia',  'insignia',  60),
  ('Meriva',    'meriva',    70),
  ('Mokka',     'mokka',     80),
  ('Vectra',    'vectra',    90),
  ('Zafira',    'zafira',   100)
) AS v(name, slug, sort_order)
WHERE m.slug = 'opel'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Peugeot (slug: peugeot) ─────────────────────────────────────────────
-- [SUGGESTED] Common Peugeot models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('107',     '107',     10),
  ('206',     '206',     20),
  ('207',     '207',     30),
  ('208',     '208',     40),
  ('2008',    '2008',    50),
  ('3008',    '3008',    60),
  ('306',     '306',     70),
  ('307',     '307',     80),
  ('308',     '308',     90),
  ('407',     '407',    100),
  ('408',     '408',    110),
  ('5008',    '5008',   120),
  ('508',     '508',    130),
  ('Expert',  'expert', 140),
  ('Partner', 'partner',150),
  ('Rifter',  'rifter', 160)
) AS v(name, slug, sort_order)
WHERE m.slug = 'peugeot'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Renault (slug: renault) ─────────────────────────────────────────────
-- [SUGGESTED] Common Renault models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Captur',   'captur',   10),
  ('Clio',     'clio',     20),
  ('Kadjar',   'kadjar',   30),
  ('Koleos',   'koleos',   40),
  ('Laguna',   'laguna',   50),
  ('Megane',   'megane',   60),
  ('Scenic',   'scenic',   70),
  ('Talisman', 'talisman', 80),
  ('Twingo',   'twingo',   90),
  ('Zoe',      'zoe',     100)
) AS v(name, slug, sort_order)
WHERE m.slug = 'renault'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Seat (slug: seat) ───────────────────────────────────────────────────
-- [SUGGESTED] Common Seat models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Alhambra', 'alhambra', 10),
  ('Arona',    'arona',    20),
  ('Ateca',    'ateca',    30),
  ('Ibiza',    'ibiza',    40),
  ('Leon',     'leon',     50),
  ('Mii',      'mii',      60),
  ('Tarraco',  'tarraco',  70),
  ('Toledo',   'toledo',   80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'seat'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Suzuki (slug: suzuki) ───────────────────────────────────────────────
-- [SUGGESTED] Common Suzuki models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Baleno',       'baleno',       10),
  ('Grand Vitara', 'grand-vitara', 20),
  ('Ignis',        'ignis',        30),
  ('Jimny',        'jimny',        40),
  ('Splash',       'splash',       50),
  ('Swift',        'swift',        60),
  ('SX4',          'sx4',          70),
  ('Vitara',       'vitara',       80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'suzuki'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Volvo (slug: volvo) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Volvo models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('S40',   's40',   10),
  ('S60',   's60',   20),
  ('S80',   's80',   30),
  ('S90',   's90',   40),
  ('V40',   'v40',   50),
  ('V60',   'v60',   60),
  ('V70',   'v70',   70),
  ('V90',   'v90',   80),
  ('XC40',  'xc40',  90),
  ('XC60',  'xc60', 100),
  ('XC70',  'xc70', 110),
  ('XC90',  'xc90', 120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'volvo'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;


-- ═════════════════════════════════════════════════════════════════════════════
-- PRIORITY 2 — COMMON MAKES
-- ═════════════════════════════════════════════════════════════════════════════

-- ── Make: Chevrolet (slug: chevrolet) ─────────────────────────────────────────
-- [SUGGESTED] Common Chevrolet models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aveo',      'aveo',      10),
  ('Camaro',    'camaro',    20),
  ('Captiva',   'captiva',   30),
  ('Cruze',     'cruze',     40),
  ('Equinox',   'equinox',   50),
  ('Malibu',    'malibu',    60),
  ('Silverado', 'silverado', 70),
  ('Spark',     'spark',     80),
  ('Traverse',  'traverse',  90)
) AS v(name, slug, sort_order)
WHERE m.slug = 'chevrolet'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Dacia (slug: dacia) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Dacia models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Dokker',   'dokker',   10),
  ('Duster',   'duster',   20),
  ('Jogger',   'jogger',   30),
  ('Lodgy',    'lodgy',    40),
  ('Logan',    'logan',    50),
  ('Sandero',  'sandero',  60),
  ('Spring',   'spring',   70)
) AS v(name, slug, sort_order)
WHERE m.slug = 'dacia'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Daewoo (slug: daewoo) ───────────────────────────────────────────────
-- [SUGGESTED] Common Daewoo models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Kalos',   'kalos',   10),
  ('Lanos',   'lanos',   20),
  ('Leganza', 'leganza', 30),
  ('Matiz',   'matiz',   40),
  ('Nubira',  'nubira',  50),
  ('Tacuma',  'tacuma',  60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'daewoo'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Jaguar (slug: jaguar) ───────────────────────────────────────────────
-- [SUGGESTED] Common Jaguar models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('E-Pace', 'e-pace', 10),
  ('F-Pace', 'f-pace', 20),
  ('F-Type', 'f-type', 30),
  ('I-Pace', 'i-pace', 40),
  ('XE',     'xe',     50),
  ('XF',     'xf',     60),
  ('XJ',     'xj',     70)
) AS v(name, slug, sort_order)
WHERE m.slug = 'jaguar'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Lada (slug: lada) ───────────────────────────────────────────────────
-- [SUGGESTED] Common Lada models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Granta',  'granta',  10),
  ('Kalina',  'kalina',  20),
  ('Largus',  'largus',  30),
  ('Niva',    'niva',    40),
  ('Priora',  'priora',  50),
  ('Vesta',   'vesta',   60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lada'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Land Rover (slug: land-rover) ───────────────────────────────────────
-- [SUGGESTED] Common Land Rover models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Defender',           'defender',             10),
  ('Discovery',          'discovery',            20),
  ('Freelander',         'freelander',           30),
  ('Range Rover',        'range-rover',          40),
  ('Range Rover Evoque', 'range-rover-evoque',   50),
  ('Range Rover Sport',  'range-rover-sport',    60),
  ('Range Rover Velar',  'range-rover-velar',    70)
) AS v(name, slug, sort_order)
WHERE m.slug = 'land-rover'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Lexus (slug: lexus) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Lexus models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('ES',  'es',  10),
  ('GS',  'gs',  20),
  ('IS',  'is',  30),
  ('LC',  'lc',  40),
  ('LS',  'ls',  50),
  ('LX',  'lx',  60),
  ('NX',  'nx',  70),
  ('RX',  'rx',  80),
  ('UX',  'ux',  90)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lexus'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: MINI (slug: mini) ───────────────────────────────────────────────────
-- [SUGGESTED] Common MINI models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Clubman',     'clubman',     10),
  ('Convertible', 'convertible', 20),
  ('Cooper',      'cooper',      30),
  ('Countryman',  'countryman',  40),
  ('Paceman',     'paceman',     50),
  ('Roadster',    'roadster',    60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mini'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Porsche (slug: porsche) ─────────────────────────────────────────────
-- [SUGGESTED] Common Porsche models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('911',       '911',       10),
  ('Boxster',   'boxster',   20),
  ('Cayenne',   'cayenne',   30),
  ('Cayman',    'cayman',    40),
  ('Macan',     'macan',     50),
  ('Panamera',  'panamera',  60),
  ('Taycan',    'taycan',    70)
) AS v(name, slug, sort_order)
WHERE m.slug = 'porsche'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Saab (slug: saab) ───────────────────────────────────────────────────
-- [SUGGESTED] Common Saab models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('900',   '900',   10),
  ('9000',  '9000',  20),
  ('9-3',   '9-3',   30),
  ('9-5',   '9-5',   40)
) AS v(name, slug, sort_order)
WHERE m.slug = 'saab'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Smart (slug: smart) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Smart models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('EQ Fortwo', 'eq-fortwo', 10),
  ('Forfour',   'forfour',   20),
  ('Fortwo',    'fortwo',    30)
) AS v(name, slug, sort_order)
WHERE m.slug = 'smart'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Subaru (slug: subaru) ───────────────────────────────────────────────
-- [SUGGESTED] Common Subaru models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('BRZ',       'brz',       10),
  ('Forester',  'forester',  20),
  ('Impreza',   'impreza',   30),
  ('Legacy',    'legacy',    40),
  ('Outback',   'outback',   50),
  ('WRX',       'wrx',       60),
  ('XV',        'xv',        70)
) AS v(name, slug, sort_order)
WHERE m.slug = 'subaru'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Tesla (slug: tesla) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Tesla models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Cybertruck', 'cybertruck', 10),
  ('Model 3',    'model-3',    20),
  ('Model S',    'model-s',    30),
  ('Model X',    'model-x',    40),
  ('Model Y',    'model-y',    50),
  ('Roadster',   'roadster',   60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'tesla'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;


-- ═════════════════════════════════════════════════════════════════════════════
-- PRIORITY 3 — EXTENDED WHITELIST MAKES
-- ═════════════════════════════════════════════════════════════════════════════

-- ── Make: Acura (slug: acura) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Acura models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('ILX',  'ilx',  10),
  ('MDX',  'mdx',  20),
  ('NSX',  'nsx',  30),
  ('RDX',  'rdx',  40),
  ('TL',   'tl',   50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'acura'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Aston Martin (slug: aston-martin) ───────────────────────────────────
-- [SUGGESTED] Common Aston Martin models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('DB9',      'db9',      10),
  ('DB11',     'db11',     20),
  ('DBS',      'dbs',      30),
  ('Rapide',   'rapide',   40),
  ('Vantage',  'vantage',  50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'aston-martin'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Bentley (slug: bentley) ─────────────────────────────────────────────
-- [SUGGESTED] Common Bentley models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Bentayga',     'bentayga',     10),
  ('Continental',  'continental',  20),
  ('Flying Spur',  'flying-spur',  30),
  ('Mulsanne',     'mulsanne',     40)
) AS v(name, slug, sort_order)
WHERE m.slug = 'bentley'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: BYD (slug: byd) ─────────────────────────────────────────────────────
-- [SUGGESTED] Common BYD models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Atto 3',   'atto-3',   10),
  ('Dolphin',  'dolphin',  20),
  ('Han',      'han',      30),
  ('Seal',     'seal',     40),
  ('Tang',     'tang',     50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'byd'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Cadillac (slug: cadillac) ───────────────────────────────────────────
-- [SUGGESTED] Common Cadillac models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('CT4',       'ct4',       10),
  ('CT5',       'ct5',       20),
  ('Escalade',  'escalade',  30),
  ('XT4',       'xt4',       40),
  ('XT5',       'xt5',       50),
  ('XT6',       'xt6',       60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'cadillac'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Chrysler (slug: chrysler) ───────────────────────────────────────────
-- [SUGGESTED] Common Chrysler models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('300',       '300',       10),
  ('Pacifica',  'pacifica',  20),
  ('Voyager',   'voyager',   30)
) AS v(name, slug, sort_order)
WHERE m.slug = 'chrysler'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Dodge (slug: dodge) ─────────────────────────────────────────────────
-- [SUGGESTED] Common Dodge models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Challenger',  'challenger',  10),
  ('Charger',     'charger',     20),
  ('Durango',     'durango',     30),
  ('Journey',     'journey',     40),
  ('Ram',         'ram',         50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'dodge'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Ferrari (slug: ferrari) ─────────────────────────────────────────────
-- [SUGGESTED] Common Ferrari models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('488',         '488',         10),
  ('812',         '812',         20),
  ('California',  'california',  30),
  ('F8',          'f8',          40),
  ('Portofino',   'portofino',   50),
  ('Roma',        'roma',        60),
  ('SF90',        'sf90',        70)
) AS v(name, slug, sort_order)
WHERE m.slug = 'ferrari'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Genesis (slug: genesis) ─────────────────────────────────────────────
-- [SUGGESTED] Common Genesis models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('G70',   'g70',   10),
  ('G80',   'g80',   20),
  ('G90',   'g90',   30),
  ('GV70',  'gv70',  40),
  ('GV80',  'gv80',  50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'genesis'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Infiniti (slug: infiniti) ───────────────────────────────────────────
-- [SUGGESTED] Common Infiniti models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Q50',   'q50',   10),
  ('Q60',   'q60',   20),
  ('QX50',  'qx50',  30),
  ('QX60',  'qx60',  40),
  ('QX80',  'qx80',  50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'infiniti'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Lamborghini (slug: lamborghini) ─────────────────────────────────────
-- [SUGGESTED] Common Lamborghini models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aventador',  'aventador',  10),
  ('Gallardo',   'gallardo',   20),
  ('Huracan',    'huracan',    30),
  ('Urus',       'urus',       40)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lamborghini'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Lancia (slug: lancia) ───────────────────────────────────────────────
-- [SUGGESTED] Common Lancia models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Delta',   'delta',   10),
  ('Musa',    'musa',    20),
  ('Thesis',  'thesis',  30),
  ('Ypsilon', 'ypsilon', 40)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lancia'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Maserati (slug: maserati) ───────────────────────────────────────────
-- [SUGGESTED] Common Maserati models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('GranCabrio',    'grancabrio',    10),
  ('GranTurismo',   'granturismo',   20),
  ('Ghibli',        'ghibli',        30),
  ('Levante',       'levante',       40),
  ('Quattroporte',  'quattroporte',  50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'maserati'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: McLaren (slug: mclaren) ─────────────────────────────────────────────
-- [SUGGESTED] Common McLaren models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('570S',    '570s',    10),
  ('720S',    '720s',    20),
  ('Artura',  'artura',  30),
  ('GT',      'gt',      40),
  ('P1',      'p1',      50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mclaren'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: MG (slug: mg) ───────────────────────────────────────────────────────
-- [SUGGESTED] Common MG models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('EHS',  'ehs',  10),
  ('HS',   'hs',   20),
  ('MG3',  'mg3',  30),
  ('MG5',  'mg5',  40),
  ('ZS',   'zs',   50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mg'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Polestar (slug: polestar) ───────────────────────────────────────────
-- [SUGGESTED] Common Polestar models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Polestar 1',  'polestar-1',  10),
  ('Polestar 2',  'polestar-2',  20),
  ('Polestar 3',  'polestar-3',  30)
) AS v(name, slug, sort_order)
WHERE m.slug = 'polestar'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Rolls Royce (slug: rolls-royce) ─────────────────────────────────────
-- [SUGGESTED] Common Rolls Royce models
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Cullinan',      'cullinan',      10),
  ('Dawn',          'dawn',          20),
  ('Ghost',         'ghost',         30),
  ('Phantom',       'phantom',       40),
  ('Silver Shadow', 'silver-shadow', 50),
  ('Wraith',        'wraith',        60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'rolls-royce'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

-- ── Make: Triumph (slug: triumph) ─────────────────────────────────────────────
-- [SUGGESTED] Common Triumph models (classic British cars)
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Herald',   'herald',   10),
  ('Spitfire', 'spitfire', 20),
  ('Stag',     'stag',     30),
  ('TR6',      'tr6',      40),
  ('TR7',      'tr7',      50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'triumph'
  AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;


-- ═════════════════════════════════════════════════════════════════════════════
-- TODO — OBSCURE / UNCERTAIN MAKES (no INSERTs — add real models manually)
-- ═════════════════════════════════════════════════════════════════════════════
-- These makes are in the whitelist but their model names are uncertain or
-- not well-known enough to suggest safely. Add real model groups manually
-- after verifying the correct model names for each make.
-- ─────────────────────────────────────────────────────────────────────────────

-- Make: Aixam          (slug: aixam)          -- TODO: add real model groups
-- Make: Alpina         (slug: alpina)         -- TODO: add real model groups (BMW sub-brand: B3, B4, B5, B7, XD3)
-- Make: Asia Motors    (slug: asia-motors)    -- TODO: add real model groups
-- Make: Aston Martin   (slug: austin)         -- TODO: add real model groups (Austin Healey: 100, 3000, Sprite)
-- Make: Austin Healey  (slug: austin-healey)  -- TODO: add real model groups
-- Make: BAIC           (slug: baic)           -- TODO: add real model groups
-- Make: BAW            (slug: baw)            -- TODO: add real model groups
-- Make: Borgward       (slug: borgward)       -- TODO: add real model groups
-- Make: Brilliance     (slug: brilliance)     -- TODO: add real model groups
-- Make: Bugatti        (slug: bugatti)        -- TODO: add real model groups (Veyron, Chiron)
-- Make: Buick          (slug: buick)          -- TODO: add real model groups (Enclave, Encore, LaCrosse, Regal)
-- Make: Caterham       (slug: caterham)       -- TODO: add real model groups (Seven)
-- Make: Chery          (slug: chery)          -- TODO: add real model groups
-- Make: Cobra          (slug: cobra)          -- TODO: add real model groups
-- Make: Corvette       (slug: corvette)       -- TODO: add real model groups (C5, C6, C7, C8)
-- Make: DeTomaso       (slug: detomaso)       -- TODO: add real model groups (Pantera, Mangusta)
-- Make: DFSK           (slug: dfsk)           -- TODO: add real model groups
-- Make: Dongfeng       (slug: dongfeng)       -- TODO: add real model groups
-- Make: Drugi          (slug: drugi)          -- TODO: add real model groups
-- Make: DS automobiles (slug: ds-automobiles) -- TODO: add real model groups (DS3, DS4, DS5, DS7, DS9)
-- Make: Elaris         (slug: elaris)         -- TODO: add real model groups
-- Make: Fisker         (slug: fisker)         -- TODO: add real model groups (Ocean, Karma)
-- Make: Forthing       (slug: forthing)       -- TODO: add real model groups
-- Make: Foton          (slug: foton)          -- TODO: add real model groups
-- Make: Geely          (slug: geely)          -- TODO: add real model groups
-- Make: GMC            (slug: gmc)            -- TODO: add real model groups (Sierra, Canyon, Yukon, Terrain, Acadia)
-- Make: Gonow          (slug: gonow)          -- TODO: add real model groups
-- Make: Great Wall     (slug: great-wall)     -- TODO: add real model groups
-- Make: GWM            (slug: gwm)            -- TODO: add real model groups
-- Make: Holden         (slug: holden)         -- TODO: add real model groups
-- Make: Honqi          (slug: honqi)          -- TODO: add real model groups
-- Make: Hummer         (slug: hummer)         -- TODO: add real model groups (H1, H2, H3)
-- Make: Ineos          (slug: ineos)          -- TODO: add real model groups (Grenadier)
-- Make: Isuzu          (slug: isuzu)          -- TODO: add real model groups (D-Max, MU-X, Trooper)
-- Make: Jac            (slug: jac)            -- TODO: add real model groups
-- Make: Konigsegg      (slug: konigsegg)      -- TODO: add real model groups (Agera, Jesko, Regera)
-- Make: Landwind       (slug: landwind)       -- TODO: add real model groups
-- Make: Leapmotor      (slug: leapmotor)      -- TODO: add real model groups
-- Make: Ligier         (slug: ligier)         -- TODO: add real model groups
-- Make: Lincoln        (slug: lincoln)        -- TODO: add real model groups (Continental, Navigator, Aviator, Corsair)
-- Make: Lotus          (slug: lotus)          -- TODO: add real model groups (Elise, Exige, Evora, Emira)
-- Make: Lucid          (slug: lucid)          -- TODO: add real model groups (Air, Gravity)
-- Make: Lynk & Co      (slug: lynk-co)        -- TODO: add real model groups (01, 02, 03, 05)
-- Make: Mahindra       (slug: mahindra)       -- TODO: add real model groups
-- Make: Maxus          (slug: maxus)          -- TODO: add real model groups
-- Make: Maybach        (slug: maybach)        -- TODO: add real model groups (S-Class, GLS)
-- Make: Morgan         (slug: morgan)         -- TODO: add real model groups (Plus 4, Plus 6, 3 Wheeler)
-- Make: Moskvitch      (slug: moskvitch)      -- TODO: add real model groups
-- Make: NIO            (slug: nio)            -- TODO: add real model groups (ET5, ET7, ES6, ES8, EL6)
-- Make: NSU            (slug: nsu)            -- TODO: add real model groups
-- Make: Oldsmobile     (slug: oldsmobile)     -- TODO: add real model groups
-- Make: Piaggio        (slug: piaggio)        -- TODO: add real model groups
-- Make: Plymouth       (slug: plymouth)       -- TODO: add real model groups
-- Make: Pontiac        (slug: pontiac)        -- TODO: add real model groups (Firebird, GTO, Trans Am, Bonneville)
-- Make: Proton         (slug: proton)         -- TODO: add real model groups
-- Make: Rover          (slug: rover)          -- TODO: add real model groups (75, 25, 45, 200, 400, 600, 800)
-- Make: Samand         (slug: samand)         -- TODO: add real model groups
-- Make: Santana        (slug: santana)        -- TODO: add real model groups
-- Make: Spyker         (slug: spyker)         -- TODO: add real model groups
-- Make: Ssangyong-KGM  (slug: ssangyong-kgm)  -- TODO: add real model groups (Rexton, Tivoli, Korando, Musso)
-- Make: SWM            (slug: swm)            -- TODO: add real model groups
-- Make: Talbot         (slug: talbot)         -- TODO: add real model groups
-- Make: Tata           (slug: tata)           -- TODO: add real model groups (Nexon, Harrier, Safari, Tiago)
-- Make: Togg           (slug: togg)           -- TODO: add real model groups (T10X, T10F)
-- Make: Trabant        (slug: trabant)        -- TODO: add real model groups (601, 1.1)
-- Make: TVR            (slug: tvr)            -- TODO: add real model groups (Griffith, Sagaris, Tuscan)
-- Make: Voyah          (slug: voyah)          -- TODO: add real model groups
-- Make: Wartburg       (slug: wartburg)       -- TODO: add real model groups (311, 353)
-- Make: WEY            (slug: wey)            -- TODO: add real model groups
-- Make: Wiesmann       (slug: wiesmann)       -- TODO: add real model groups (GT, MF3, MF4, MF5)
-- Make: XEV            (slug: xev)            -- TODO: add real model groups
-- Make: Xiaomi         (slug: xiaomi)         -- TODO: add real model groups (SU7)
-- Make: XPeng          (slug: xpeng)          -- TODO: add real model groups (G3, G6, G9, P5, P7)
-- Make: Zastava        (slug: zastava)        -- TODO: add real model groups (101, 128, Yugo)
-- Make: Zeekr          (slug: zeekr)          -- TODO: add real model groups (001, 007, 009, X)

-- ─────────────────────────────────────────────────────────────────────────────
-- END OF FILE
-- ─────────────────────────────────────────────────────────────────────────────
-- Summary:
--   Priority 1 (mainstream EU/BiH): 18 makes with SUGGESTED INSERTs
--   Priority 2 (common):            13 makes with SUGGESTED INSERTs
--   Priority 3 (extended):          18 makes with SUGGESTED INSERTs
--   TODO (obscure/uncertain):       ~74 makes — commented sections only
--
-- Total makes with SUGGESTED INSERTs: 49
-- Total model groups suggested:       ~350
--
-- Execution order:
--   1. Run PHASE 1 analysis query (read-only) to confirm zero-model makes
--   2. Review and trim this file to only the makes confirmed in step 1
--   3. Execute in Supabase SQL Editor with service role
--   4. Verify: SELECT m.name, COUNT(g.id) AS groups
--              FROM car_makes m
--              LEFT JOIN car_model_groups g ON g.make_id = m.id AND g.is_active = true
--              WHERE m.is_visible = true
--              GROUP BY m.name ORDER BY groups DESC, m.name;
-- ─────────────────────────────────────────────────────────────────────────────
