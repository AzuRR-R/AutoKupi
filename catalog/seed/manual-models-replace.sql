-- ─────────────────────────────────────────────────────────────────────────────
-- catalog/seed/manual-models-replace.sql
--
-- REPLACES the entire car_model_groups catalog with the curated source-of-truth
-- list. All existing car_model_variants and car_model_groups are deleted first.
--
-- Make slug mapping (list name → DB slug):
--   "Citroën"          → citroen       (diacritic alias)
--   "Škoda"            → skoda         (diacritic alias)
--   "De Tomaso"        → detomaso
--   "Hongqi"           → honqi
--   "Koenigsegg"       → konigsegg
--   "Mini"             → mini
--   "SsangYong"        → ssangyong-kgm
--   "DS Automobiles"   → ds-automobiles
--   "BAW"              → baw
--   "GWM"              → gwm
--
-- Unique constraint: (make_id, name)
-- Source: 'manual' | is_active: true | sort_order: increments of 10
-- DO NOT EXECUTE without reviewing. Run in Supabase SQL Editor (service role).
-- ─────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── Safety: NULL out FK references in cars before deleting catalog rows ───────
UPDATE cars SET model_id = NULL, variant_id = NULL
WHERE model_id IS NOT NULL OR variant_id IS NOT NULL;

-- ── Delete all variants first ─────────────────────────────────────────────────
DELETE FROM car_model_variants;

-- ── Delete all model groups (cascades to car_models, catalog_model_sources) ──
DELETE FROM car_model_groups;

-- ═════════════════════════════════════════════════════════════════════════════
-- INSERTS — one batch per make, in source-of-truth order
-- ═════════════════════════════════════════════════════════════════════════════
-- ── Acura (slug: acura) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Integra','integra',10),
  ('TLX','tlx',20),
  ('ILX','ilx',30),
  ('RLX','rlx',40),
  ('TL','tl',50),
  ('TSX','tsx',60),
  ('Legend','legend',70),
  ('Vigor','vigor',80),
  ('MDX','mdx',90),
  ('RDX','rdx',100),
  ('ADX','adx',110),
  ('ZDX','zdx',120),
  ('SLX','slx',130),
  ('NSX','nsx',140),
  ('RSX','rsx',150)
) AS v(name, slug, sort_order)
WHERE m.slug = 'acura' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Aixam (slug: aixam) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aixam 400','aixam-400',10),
  ('Aixam 500','aixam-500',20),
  ('Aixam A540','aixam-a540',30),
  ('Aixam A550','aixam-a550',40),
  ('Aixam Crossline','aixam-crossline',50),
  ('Aixam Scouty','aixam-scouty',60),
  ('Aixam City','aixam-city',70),
  ('Aixam Coupe','aixam-coupe',80),
  ('Aixam Crossline Evo','aixam-crossline-evo',90),
  ('Aixam Crossover','aixam-crossover',100),
  ('Aixam Minauto','aixam-minauto',110),
  ('Aixam e-City','aixam-e-city',120),
  ('Aixam e-Coupe','aixam-e-coupe',130),
  ('Aixam e-Crossover','aixam-e-crossover',140),
  ('Aixam D-Truck','aixam-d-truck',150),
  ('Aixam Mega (Mega City, Mega Multitruck)','aixam-mega-mega-city-mega-multitruck',160)
) AS v(name, slug, sort_order)
WHERE m.slug = 'aixam' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Alfa Romeo (slug: alfa-romeo) ────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('4C','4c',10),
  ('8C Competizione','8c-competizione',20),
  ('33','33',30),
  ('33 Stradale','33-stradale',40),
  ('75','75',50),
  ('90','90',60),
  ('145','145',70),
  ('146','146',80),
  ('147','147',90),
  ('155','155',100),
  ('156','156',110),
  ('159','159',120),
  ('164','164',130),
  ('166','166',140),
  ('Alfasud','alfasud',150),
  ('Alfetta','alfetta',160),
  ('Arna','arna',170),
  ('Brera','brera',180),
  ('Giulia','giulia',190),
  ('Giulietta','giulietta',200),
  ('GT','gt',210),
  ('GTV','gtv',220),
  ('MiTo','mito',230),
  ('Montreal','montreal',240),
  ('Spider','spider',250),
  ('Stelvio','stelvio',260),
  ('Tonale','tonale',270),
  ('SZ','sz',280),
  ('RZ','rz',290),
  ('Junior','junior',300)
) AS v(name, slug, sort_order)
WHERE m.slug = 'alfa-romeo' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Alpina (slug: alpina) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('B3','b3',10),
  ('B4','b4',20),
  ('B5','b5',30),
  ('B6','b6',40),
  ('B7','b7',50),
  ('B8','b8',60),
  ('B10','b10',70),
  ('B11','b11',80),
  ('B12','b12',90),
  ('B13','b13',100),
  ('B3 GT','b3-gt',110),
  ('B5 GT','b5-gt',120),
  ('XB3','xb3',130),
  ('XB4','xb4',140),
  ('XB7','xb7',150),
  ('XD3','xd3',160),
  ('XD4','xd4',170),
  ('Roadster S','roadster-s',180),
  ('Z1','z1',190),
  ('Alpina D3','alpina-d3',200),
  ('D5','d5',210),
  ('D10','d10',220)
) AS v(name, slug, sort_order)
WHERE m.slug = 'alpina' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Asia Motors (slug: asia-motors) ──────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Rocsta','rocsta',10),
  ('Topic','topic',20),
  ('Retona','retona',30),
  ('Towner','towner',40),
  ('Hi-Topic','hi-topic',50),
  ('AM825','am825',60),
  ('AM815','am815',70),
  ('AM808','am808',80),
  ('AM825 Military','am825-military',90),
  ('K-111','k-111',100),
  ('K-311','k-311',110),
  ('K-511','k-511',120),
  ('Granto','granto',130),
  ('Cosmos','cosmos',140),
  ('Combi','combi',150)
) AS v(name, slug, sort_order)
WHERE m.slug = 'asia-motors' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Aston Martin (slug: aston-martin) ────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('DB1','db1',10),
  ('DB2','db2',20),
  ('DB2/4','db2-4',30),
  ('DB3','db3',40),
  ('DB4','db4',50),
  ('DB5','db5',60),
  ('DB6','db6',70),
  ('DB7','db7',80),
  ('DB9','db9',90),
  ('DB10','db10',100),
  ('DB11','db11',110),
  ('DB12','db12',120),
  ('DBS','dbs',130),
  ('DBS Superleggera','dbs-superleggera',140),
  ('DBX','dbx',150),
  ('Cygnet','cygnet',160),
  ('Lagonda','lagonda',170),
  ('Rapide','rapide',180),
  ('V8 Vantage','v8-vantage',190),
  ('V12 Vantage','v12-vantage',200),
  ('Vantage','vantage',210),
  ('Vanquish','vanquish',220),
  ('Virage','virage',230),
  ('Valhalla','valhalla',240),
  ('Valkyrie','valkyrie',250),
  ('Victor','victor',260),
  ('One-77','one-77',270),
  ('Vulcan','vulcan',280),
  ('Speedster','speedster',290),
  ('Bulldog','bulldog',300)
) AS v(name, slug, sort_order)
WHERE m.slug = 'aston-martin' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Audi (slug: audi) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('50','50',10),
  ('80','80',20),
  ('90','90',30),
  ('100','100',40),
  ('200','200',50),
  ('A1','a1',60),
  ('A2','a2',70),
  ('A3','a3',80),
  ('A4','a4',90),
  ('A5','a5',100),
  ('A6','a6',110),
  ('A7','a7',120),
  ('A8','a8',130),
  ('e-tron','e-tron',140),
  ('e-tron GT','e-tron-gt',150),
  ('Q2','q2',160),
  ('Q3','q3',170),
  ('Q4 e-tron','q4-e-tron',180),
  ('Q5','q5',190),
  ('Q6 e-tron','q6-e-tron',200),
  ('Q7','q7',210),
  ('Q8','q8',220),
  ('TT','tt',230),
  ('R8','r8',240),
  ('RS2','rs2',250),
  ('S1','s1',260),
  ('S2','s2',270),
  ('S3','s3',280),
  ('S4','s4',290),
  ('S5','s5',300),
  ('S6','s6',310),
  ('S7','s7',320),
  ('S8','s8',330),
  ('SQ2','sq2',340),
  ('SQ5','sq5',350),
  ('SQ7','sq7',360),
  ('SQ8','sq8',370),
  ('RS3','rs3',380),
  ('RS4','rs4',390),
  ('RS5','rs5',400),
  ('RS6','rs6',410),
  ('RS7','rs7',420),
  ('RS Q3','rs-q3',430),
  ('RS Q8','rs-q8',440),
  ('Allroad','allroad',450),
  ('Sport quattro','sport-quattro',460)
) AS v(name, slug, sort_order)
WHERE m.slug = 'audi' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Austin (slug: austin) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('7','7',10),
  ('8','8',20),
  ('10','10',30),
  ('12','12',40),
  ('16','16',50),
  ('A30','a30',60),
  ('A35','a35',70),
  ('A40','a40',80),
  ('A50','a50',90),
  ('A55','a55',100),
  ('A60','a60',110),
  ('A70','a70',120),
  ('A90','a90',130),
  ('A99','a99',140),
  ('Allegro','allegro',150),
  ('Ambassador','ambassador',160),
  ('Cambridge','cambridge',170),
  ('Maestro','maestro',180),
  ('Maxi','maxi',190),
  ('Metro','metro',200),
  ('Mini','mini',210),
  ('Montego','montego',220),
  ('Princess','princess',230),
  ('Somerset','somerset',240),
  ('Westminster','westminster',250),
  ('Healey','healey',260),
  ('Atlantic','atlantic',270),
  ('Gypsy','gypsy',280),
  ('Gipsy','gipsy',290),
  ('Sheerline','sheerline',300),
  ('Ten','ten',310),
  ('Sixteen','sixteen',320)
) AS v(name, slug, sort_order)
WHERE m.slug = 'austin' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Austin-Healey (slug: austin-healey) ──────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('100','100',10),
  ('100-4','100-4',20),
  ('100-6','100-6',30),
  ('3000','3000',40),
  ('Sprite','sprite',50),
  ('Sebring','sebring',60),
  ('100S','100s',70),
  ('3000 Mk I','3000-mk-i',80),
  ('3000 Mk II','3000-mk-ii',90),
  ('3000 Mk III','3000-mk-iii',100)
) AS v(name, slug, sort_order)
WHERE m.slug = 'austin-healey' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── BAIC (slug: baic) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Beijing BJ20','beijing-bj20',10),
  ('Beijing BJ30','beijing-bj30',20),
  ('Beijing BJ40','beijing-bj40',30),
  ('Beijing BJ60','beijing-bj60',40),
  ('Beijing BJ80','beijing-bj80',50),
  ('Beijing X3','beijing-x3',60),
  ('Beijing X5','beijing-x5',70),
  ('Beijing X7','beijing-x7',80),
  ('Beijing EU5','beijing-eu5',90),
  ('Beijing EX3','beijing-ex3',100),
  ('Beijing EX5','beijing-ex5',110),
  ('Beijing U5','beijing-u5',120),
  ('Beijing U7','beijing-u7',130),
  ('Arcfox Alpha S','arcfox-alpha-s',140),
  ('Arcfox Alpha T','arcfox-alpha-t',150),
  ('BAIC Senova D20','baic-senova-d20',160),
  ('BAIC Senova D50','baic-senova-d50',170),
  ('BAIC Senova D70','baic-senova-d70',180),
  ('BAIC Senova X25','baic-senova-x25',190),
  ('BAIC Senova X35','baic-senova-x35',200),
  ('BAIC Senova X55','baic-senova-x55',210),
  ('BAIC Senova X65','baic-senova-x65',220)
) AS v(name, slug, sort_order)
WHERE m.slug = 'baic' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── BAW (slug: baw) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('BJ212','bj212',10),
  ('BJ2020','bj2020',20),
  ('BJ2022','bj2022',30),
  ('BJ2032','bj2032',40),
  ('BJ2036','bj2036',50),
  ('BJ2040','bj2040',60),
  ('BJ80','bj80',70),
  ('Luba','luba',80),
  ('Yusheng','yusheng',90),
  ('Warrior (Yongshi)','warrior-yongshi',100),
  ('Flagship','flagship',110),
  ('Land King','land-king',120),
  ('Qishi','qishi',130),
  ('T007','t007',140),
  ('T205','t205',150),
  ('T306','t306',160),
  ('T307','t307',170)
) AS v(name, slug, sort_order)
WHERE m.slug = 'baw' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Bentley (slug: bentley) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('3 Litre','3-litre',10),
  ('4.5 Litre','45-litre',20),
  ('6.5 Litre','65-litre',30),
  ('8 Litre','8-litre',40),
  ('Arnage','arnage',50),
  ('Azure','azure',60),
  ('Bentayga','bentayga',70),
  ('Brooklands','brooklands',80),
  ('Continental GT','continental-gt',90),
  ('Continental GTC','continental-gtc',100),
  ('Continental Flying Spur','continental-flying-spur',110),
  ('Flying Spur','flying-spur',120),
  ('Mark V','mark-v',130),
  ('Mark VI','mark-vi',140),
  ('Mulsanne','mulsanne',150),
  ('R Type','r-type',160),
  ('S1','s1',170),
  ('S2','s2',180),
  ('S3','s3',190),
  ('T1','t1',200),
  ('T2','t2',210),
  ('Turbo R','turbo-r',220),
  ('Turbo RT','turbo-rt',230),
  ('Turbo S','turbo-s',240),
  ('Bentley Eight','bentley-eight',250),
  ('Bentley Speed Six','bentley-speed-six',260)
) AS v(name, slug, sort_order)
WHERE m.slug = 'bentley' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── BMW (slug: bmw) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('1 Series','1-series',10),
  ('2 Series','2-series',20),
  ('3 Series','3-series',30),
  ('4 Series','4-series',40),
  ('5 Series','5-series',50),
  ('6 Series','6-series',60),
  ('7 Series','7-series',70),
  ('8 Series','8-series',80),
  ('X1','x1',90),
  ('X2','x2',100),
  ('X3','x3',110),
  ('X4','x4',120),
  ('X5','x5',130),
  ('X6','x6',140),
  ('X7','x7',150),
  ('Z1','z1',160),
  ('Z3','z3',170),
  ('Z4','z4',180),
  ('Z8','z8',190),
  ('i3','i3',200),
  ('i4','i4',210),
  ('i5','i5',220),
  ('i7','i7',230),
  ('i8','i8',240),
  ('iX','ix',250),
  ('iX1','ix1',260),
  ('iX2','ix2',270),
  ('iX3','ix3',280),
  ('M1','m1',290),
  ('M2','m2',300),
  ('M3','m3',310),
  ('M4','m4',320),
  ('M5','m5',330),
  ('M6','m6',340),
  ('M8','m8',350),
  ('XM','xm',360)
) AS v(name, slug, sort_order)
WHERE m.slug = 'bmw' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Borgward (slug: borgward) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Hansa 1500','hansa-1500',10),
  ('Hansa 1800','hansa-1800',20),
  ('Hansa 2400','hansa-2400',30),
  ('Isabella','isabella',40),
  ('Isabella Coupe','isabella-coupe',50),
  ('P100','p100',60),
  ('Arabella','arabella',70),
  ('BX3','bx3',80),
  ('BX5','bx5',90),
  ('BX6','bx6',100),
  ('BX7','bx7',110),
  ('BXi7','bxi7',120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'borgward' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Brilliance (slug: brilliance) ────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('BC3','bc3',10),
  ('BS2','bs2',20),
  ('BS4','bs4',30),
  ('BS6','bs6',40),
  ('H220','h220',50),
  ('H230','h230',60),
  ('H320','h320',70),
  ('H330','h330',80),
  ('H530','h530',90),
  ('V3','v3',100),
  ('V5','v5',110),
  ('V6','v6',120),
  ('V7','v7',130),
  ('M1','m1',140),
  ('M2','m2',150),
  ('FRV','frv',160),
  ('FSV','fsv',170),
  ('FRV Cross','frv-cross',180),
  ('Jinbei Haise','jinbei-haise',190),
  ('Jinbei Granse','jinbei-granse',200),
  ('Jinbei S50','jinbei-s50',210)
) AS v(name, slug, sort_order)
WHERE m.slug = 'brilliance' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Bugatti (slug: bugatti) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Type 13','type-13',10),
  ('Type 35','type-35',20),
  ('Type 41 Royale','type-41-royale',30),
  ('Type 43','type-43',40),
  ('Type 46','type-46',50),
  ('Type 50','type-50',60),
  ('Type 55','type-55',70),
  ('Type 57','type-57',80),
  ('EB110','eb110',90),
  ('Veyron','veyron',100),
  ('Chiron','chiron',110),
  ('Divo','divo',120),
  ('Centodieci','centodieci',130),
  ('La Voiture Noire','la-voiture-noire',140),
  ('Bolide','bolide',150),
  ('Mistral','mistral',160),
  ('Tourbillon','tourbillon',170)
) AS v(name, slug, sort_order)
WHERE m.slug = 'bugatti' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Buick (slug: buick) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Century','century',10),
  ('Electra','electra',20),
  ('Enclave','enclave',30),
  ('Encore','encore',40),
  ('Encore GX','encore-gx',50),
  ('Envista','envista',60),
  ('Envision','envision',70),
  ('Excelle','excelle',80),
  ('GL8','gl8',90),
  ('Lacrosse','lacrosse',100),
  ('LeSabre','lesabre',110),
  ('Lucerne','lucerne',120),
  ('Park Avenue','park-avenue',130),
  ('Rainier','rainier',140),
  ('Reatta','reatta',150),
  ('Regal','regal',160),
  ('Rendezvous','rendezvous',170),
  ('Riviera','riviera',180),
  ('Roadmaster','roadmaster',190),
  ('Skyhawk','skyhawk',200),
  ('Skylark','skylark',210),
  ('Somerset','somerset',220),
  ('Terraza','terraza',230),
  ('Verano','verano',240),
  ('Wildcat','wildcat',250),
  ('Cascada','cascada',260),
  ('Velite 5','velite-5',270),
  ('Velite 6','velite-6',280),
  ('Velite 7','velite-7',290)
) AS v(name, slug, sort_order)
WHERE m.slug = 'buick' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── BYD (slug: byd) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('F0','f0',10),
  ('F3','f3',20),
  ('F3R','f3r',30),
  ('F6','f6',40),
  ('G3','g3',50),
  ('G5','g5',60),
  ('G6','g6',70),
  ('L3','l3',80),
  ('S6','s6',90),
  ('S7','s7',100),
  ('M6','m6',110),
  ('Qin','qin',120),
  ('Qin Plus','qin-plus',130),
  ('Song','song',140),
  ('Song Plus','song-plus',150),
  ('Song Pro','song-pro',160),
  ('Song L','song-l',170),
  ('Tang','tang',180),
  ('Yuan','yuan',190),
  ('Yuan Plus (Atto 3)','yuan-plus-atto-3',200),
  ('Han','han',210),
  ('Seal','seal',220),
  ('Seal U','seal-u',230),
  ('Dolphin','dolphin',240),
  ('Seagull','seagull',250),
  ('e1','e1',260),
  ('e2','e2',270),
  ('e3','e3',280),
  ('D1','d1',290),
  ('Destroyer 05','destroyer-05',300),
  ('Frigate 07','frigate-07',310)
) AS v(name, slug, sort_order)
WHERE m.slug = 'byd' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Cadillac (slug: cadillac) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('ATS','ats',10),
  ('ATS-V','ats-v',20),
  ('BLS','bls',30),
  ('CT4','ct4',40),
  ('CT4-V','ct4-v',50),
  ('CT5','ct5',60),
  ('CT5-V','ct5-v',70),
  ('CT6','ct6',80),
  ('CT6-V','ct6-v',90),
  ('CTS','cts',100),
  ('CTS-V','cts-v',110),
  ('DTS','dts',120),
  ('ELR','elr',130),
  ('Eldorado','eldorado',140),
  ('Escalade','escalade',150),
  ('Escalade ESV','escalade-esv',160),
  ('Escalade EXT','escalade-ext',170),
  ('Lyriq','lyriq',180),
  ('Optiq','optiq',190),
  ('Seville','seville',200),
  ('SRX','srx',210),
  ('STS','sts',220),
  ('XLR','xlr',230),
  ('XT4','xt4',240),
  ('XT5','xt5',250),
  ('XT6','xt6',260),
  ('XTS','xts',270)
) AS v(name, slug, sort_order)
WHERE m.slug = 'cadillac' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Caterham (slug: caterham) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('7','7',10),
  ('Seven 160','seven-160',20),
  ('Seven 170','seven-170',30),
  ('Seven 270','seven-270',40),
  ('Seven 310','seven-310',50),
  ('Seven 360','seven-360',60),
  ('Seven 420','seven-420',70),
  ('Seven 485','seven-485',80),
  ('Seven 620','seven-620',90),
  ('Super Seven','super-seven',100),
  ('CSR','csr',110),
  ('CSR 200','csr-200',120),
  ('CSR 260','csr-260',130),
  ('SP/300.R','sp-300r',140),
  ('Project V','project-v',150)
) AS v(name, slug, sort_order)
WHERE m.slug = 'caterham' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Chery (slug: chery) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('A1','a1',10),
  ('A3','a3',20),
  ('A5','a5',30),
  ('Arrizo 3','arrizo-3',40),
  ('Arrizo 5','arrizo-5',50),
  ('Arrizo 6','arrizo-6',60),
  ('Arrizo 7','arrizo-7',70),
  ('Arrizo 8','arrizo-8',80),
  ('Bonus','bonus',90),
  ('Cowin','cowin',100),
  ('Eastar','eastar',110),
  ('Fulwin','fulwin',120),
  ('Jaggi','jaggi',130),
  ('Karry','karry',140),
  ('QQ','qq',150),
  ('QQ3','qq3',160),
  ('QQ6','qq6',170),
  ('QQme','qqme',180),
  ('Tiggo','tiggo',190),
  ('Tiggo 2','tiggo-2',200),
  ('Tiggo 3','tiggo-3',210),
  ('Tiggo 4','tiggo-4',220),
  ('Tiggo 5','tiggo-5',230),
  ('Tiggo 7','tiggo-7',240),
  ('Tiggo 8','tiggo-8',250),
  ('Omoda 5','omoda-5',260),
  ('Exeed LX','exeed-lx',270),
  ('Exeed TX','exeed-tx',280),
  ('Exeed VX','exeed-vx',290)
) AS v(name, slug, sort_order)
WHERE m.slug = 'chery' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Chevrolet (slug: chevrolet) ──────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Astro','astro',10),
  ('Avalanche','avalanche',20),
  ('Aveo','aveo',30),
  ('Bel Air','bel-air',40),
  ('Beretta','beretta',50),
  ('Blazer','blazer',60),
  ('Bolt','bolt',70),
  ('Camaro','camaro',80),
  ('Caprice','caprice',90),
  ('Captiva','captiva',100),
  ('Cavalier','cavalier',110),
  ('Chevelle','chevelle',120),
  ('Chevy Van','chevy-van',130),
  ('Cobalt','cobalt',140),
  ('Colorado','colorado',150),
  ('Corsica','corsica',160),
  ('Corvair','corvair',170),
  ('Corvette','corvette',180),
  ('Cruze','cruze',190),
  ('El Camino','el-camino',200),
  ('Epica','epica',210),
  ('Equinox','equinox',220),
  ('Evanda','evanda',230),
  ('Express','express',240),
  ('HHR','hhr',250),
  ('Impala','impala',260),
  ('Kalos','kalos',270),
  ('Lacetti','lacetti',280),
  ('Lumina','lumina',290),
  ('Malibu','malibu',300),
  ('Matiz','matiz',310),
  ('Monte Carlo','monte-carlo',320),
  ('Niva','niva',330),
  ('Nubira','nubira',340),
  ('Orlando','orlando',350),
  ('Rezzo','rezzo',360),
  ('Silverado','silverado',370),
  ('Sonic','sonic',380),
  ('Spark','spark',390),
  ('SS','ss',400),
  ('Suburban','suburban',410),
  ('Tahoe','tahoe',420),
  ('Tracker','tracker',430),
  ('TrailBlazer','trailblazer',440),
  ('Traverse','traverse',450),
  ('Trax','trax',460),
  ('Uplander','uplander',470),
  ('Venture','venture',480),
  ('Volt','volt',490),
  ('SSR','ssr',500)
) AS v(name, slug, sort_order)
WHERE m.slug = 'chevrolet' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Chrysler (slug: chrysler) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('300','300',10),
  ('300C','300c',20),
  ('200','200',30),
  ('Aspen','aspen',40),
  ('Cirrus','cirrus',50),
  ('Concorde','concorde',60),
  ('Cordoba','cordoba',70),
  ('Crossfire','crossfire',80),
  ('Daytona','daytona',90),
  ('Dynasty','dynasty',100),
  ('Fifth Avenue','fifth-avenue',110),
  ('Imperial','imperial',120),
  ('Intrepid','intrepid',130),
  ('Laser','laser',140),
  ('LeBaron','lebaron',150),
  ('LHS','lhs',160),
  ('New Yorker','new-yorker',170),
  ('Newport','newport',180),
  ('Pacifica','pacifica',190),
  ('Prowler','prowler',200),
  ('PT Cruiser','pt-cruiser',210),
  ('Sebring','sebring',220),
  ('Stratus','stratus',230),
  ('TC by Maserati','tc-by-maserati',240),
  ('Town & Country','town-country',250),
  ('Voyager','voyager',260),
  ('Vision','vision',270),
  ('Windsor','windsor',280),
  ('Valiant','valiant',290)
) AS v(name, slug, sort_order)
WHERE m.slug = 'chrysler' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Citroen (slug: citroen) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('2CV','2cv',10),
  ('AX','ax',20),
  ('BX','bx',30),
  ('C1','c1',40),
  ('C2','c2',50),
  ('C3','c3',60),
  ('C3 Aircross','c3-aircross',70),
  ('C3 Picasso','c3-picasso',80),
  ('C4','c4',90),
  ('C4 Aircross','c4-aircross',100),
  ('C4 Cactus','c4-cactus',110),
  ('C4 Picasso','c4-picasso',120),
  ('C4 SpaceTourer','c4-spacetourer',130),
  ('C5','c5',140),
  ('C5 Aircross','c5-aircross',150),
  ('C6','c6',160),
  ('C8','c8',170),
  ('CX','cx',180),
  ('DS','ds',190),
  ('DS3','ds3',200),
  ('DS4','ds4',210),
  ('DS5','ds5',220),
  ('Dyane','dyane',230),
  ('Evasion','evasion',240),
  ('GSA','gsa',250),
  ('Jumper','jumper',260),
  ('Jumpy','jumpy',270),
  ('LNA','lna',280),
  ('Nemo','nemo',290),
  ('Saxo','saxo',300),
  ('SM','sm',310),
  ('Visa','visa',320),
  ('Xantia','xantia',330),
  ('XM','xm',340),
  ('Xsara','xsara',350),
  ('Xsara Picasso','xsara-picasso',360),
  ('Berlingo','berlingo',370),
  ('SpaceTourer','spacetourer',380)
) AS v(name, slug, sort_order)
WHERE m.slug = 'citroen' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Cobra (slug: cobra) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Cobra 260','cobra-260',10),
  ('Cobra 289','cobra-289',20),
  ('Cobra 427','cobra-427',30),
  ('Cobra Daytona Coupe','cobra-daytona-coupe',40),
  ('Cobra Mk I','cobra-mk-i',50),
  ('Cobra Mk II','cobra-mk-ii',60),
  ('Cobra Mk III','cobra-mk-iii',70),
  ('Cobra Mk IV','cobra-mk-iv',80),
  ('Cobra Super Snake','cobra-super-snake',90)
) AS v(name, slug, sort_order)
WHERE m.slug = 'cobra' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Corvette (slug: corvette) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('C1','c1',10),
  ('C2','c2',20),
  ('C3','c3',30),
  ('C4','c4',40),
  ('C5','c5',50),
  ('C6','c6',60),
  ('C7','c7',70),
  ('C8','c8',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'corvette' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Cupra (slug: cupra) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Ateca','ateca',10),
  ('Born','born',20),
  ('Formentor','formentor',30),
  ('Leon','leon',40),
  ('Leon Sportstourer','leon-sportstourer',50),
  ('Tavascan','tavascan',60),
  ('Terramar','terramar',70),
  ('Raval','raval',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'cupra' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Dacia (slug: dacia) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('1100','1100',10),
  ('1300','1300',20),
  ('1310','1310',30),
  ('1320','1320',40),
  ('1325 Liberta','1325-liberta',50),
  ('1410','1410',60),
  ('Nova','nova',70),
  ('SupeRNova','supernova',80),
  ('Solenza','solenza',90),
  ('Logan','logan',100),
  ('Logan MCV','logan-mcv',110),
  ('Logan Pick-Up','logan-pick-up',120),
  ('Sandero','sandero',130),
  ('Sandero Stepway','sandero-stepway',140),
  ('Duster','duster',150),
  ('Lodgy','lodgy',160),
  ('Dokker','dokker',170),
  ('Dokker Van','dokker-van',180),
  ('Spring','spring',190),
  ('Jogger','jogger',200),
  ('Bigster','bigster',210)
) AS v(name, slug, sort_order)
WHERE m.slug = 'dacia' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Daewoo (slug: daewoo) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Arcadia','arcadia',10),
  ('Espero','espero',20),
  ('Evanda','evanda',30),
  ('Gentra','gentra',40),
  ('Kalos','kalos',50),
  ('Korando','korando',60),
  ('Lacetti','lacetti',70),
  ('Lanos','lanos',80),
  ('Leganza','leganza',90),
  ('LeMans','lemans',100),
  ('Magnus','magnus',110),
  ('Matiz','matiz',120),
  ('Musso','musso',130),
  ('Nexia','nexia',140),
  ('Nubira','nubira',150),
  ('Prince','prince',160),
  ('Racer','racer',170),
  ('Rezzo','rezzo',180),
  ('Tacuma','tacuma',190),
  ('Tico','tico',200),
  ('Tosca','tosca',210),
  ('Winstorm','winstorm',220),
  ('Chairman','chairman',230)
) AS v(name, slug, sort_order)
WHERE m.slug = 'daewoo' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Daihatsu (slug: daihatsu) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Applause','applause',10),
  ('Atrai','atrai',20),
  ('Bee','bee',30),
  ('Boon','boon',40),
  ('Cast','cast',50),
  ('Ceria','ceria',60),
  ('Charade','charade',70),
  ('Charmant','charmant',80),
  ('Copen','copen',90),
  ('Cuore','cuore',100),
  ('Delta','delta',110),
  ('Esse','esse',120),
  ('Fellow','fellow',130),
  ('Feroza','feroza',140),
  ('Gran Move','gran-move',150),
  ('Hijet','hijet',160),
  ('Leeza','leeza',170),
  ('Materia','materia',180),
  ('Max','max',190),
  ('Mebius','mebius',200),
  ('Midget','midget',210),
  ('Mira','mira',220),
  ('Mira Gino','mira-gino',230),
  ('Move','move',240),
  ('Move Canbus','move-canbus',250),
  ('Naked','naked',260),
  ('Opti','opti',270),
  ('Pyzar','pyzar',280),
  ('Rocky','rocky',290),
  ('Rugger','rugger',300),
  ('Sirion','sirion',310),
  ('Sonica','sonica',320),
  ('Storia','storia',330),
  ('Taft','taft',340),
  ('Tanto','tanto',350),
  ('Terios','terios',360),
  ('Terios Kid','terios-kid',370),
  ('Thor','thor',380),
  ('Trevis','trevis',390),
  ('Wake','wake',400),
  ('YRV','yrv',410)
) AS v(name, slug, sort_order)
WHERE m.slug = 'daihatsu' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── De Tomaso (slug: detomaso) ───────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Vallelunga','vallelunga',10),
  ('Mangusta','mangusta',20),
  ('Pantera','pantera',30),
  ('Longchamp','longchamp',40),
  ('Deauville','deauville',50),
  ('Guara','guara',60),
  ('Bigua','bigua',70),
  ('Mangusta (1990s)','mangusta-1990s',80),
  ('P72','p72',90),
  ('P900','p900',100)
) AS v(name, slug, sort_order)
WHERE m.slug = 'detomaso' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── DFSK (slug: dfsk) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('C31','c31',10),
  ('C32','c32',20),
  ('C35','c35',30),
  ('C37','c37',40),
  ('Fengon 500','fengon-500',50),
  ('Fengon 560','fengon-560',60),
  ('Fengon 580','fengon-580',70),
  ('Fengon ix5','fengon-ix5',80),
  ('Fengon ix7','fengon-ix7',90),
  ('Glory 330','glory-330',100),
  ('Glory 360','glory-360',110),
  ('Glory 500','glory-500',120),
  ('Glory 580','glory-580',130),
  ('Seres 3','seres-3',140),
  ('Seres 5','seres-5',150),
  ('Seres SF5','seres-sf5',160)
) AS v(name, slug, sort_order)
WHERE m.slug = 'dfsk' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Dodge (slug: dodge) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Avenger','avenger',10),
  ('Caliber','caliber',20),
  ('Caravan','caravan',30),
  ('Challenger','challenger',40),
  ('Charger','charger',50),
  ('Colt','colt',60),
  ('Coronet','coronet',70),
  ('Dakota','dakota',80),
  ('Dart','dart',90),
  ('Daytona','daytona',100),
  ('Durango','durango',110),
  ('Grand Caravan','grand-caravan',120),
  ('Hornet','hornet',130),
  ('Intrepid','intrepid',140),
  ('Journey','journey',150),
  ('Magnum','magnum',160),
  ('Monaco','monaco',170),
  ('Neon','neon',180),
  ('Nitro','nitro',190),
  ('Omni','omni',200),
  ('Polara','polara',210),
  ('Ram','ram',220),
  ('Ramcharger','ramcharger',230),
  ('Shadow','shadow',240),
  ('Spirit','spirit',250),
  ('Stealth','stealth',260),
  ('Stratus','stratus',270),
  ('Viper','viper',280),
  ('WC Series','wc-series',290)
) AS v(name, slug, sort_order)
WHERE m.slug = 'dodge' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Dongfeng (slug: dongfeng) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aeolus AX3','aeolus-ax3',10),
  ('Aeolus AX4','aeolus-ax4',20),
  ('Aeolus AX5','aeolus-ax5',30),
  ('Aeolus AX7','aeolus-ax7',40),
  ('Aeolus Yixuan','aeolus-yixuan',50),
  ('Aeolus E70','aeolus-e70',60),
  ('Fengshen A30','fengshen-a30',70),
  ('Fengshen A60','fengshen-a60',80),
  ('Fengshen AX7','fengshen-ax7',90),
  ('Fengguang 330','fengguang-330',100),
  ('Fengguang 360','fengguang-360',110),
  ('Fengguang 370','fengguang-370',120),
  ('Fengguang 580','fengguang-580',130),
  ('Fengon 500','fengon-500',140),
  ('Fengon 560','fengon-560',150),
  ('Fengon 580','fengon-580',160),
  ('Fengon ix5','fengon-ix5',170),
  ('Fengon ix7','fengon-ix7',180),
  ('Rich 6','rich-6',190),
  ('Warrior M50','warrior-m50',200),
  ('Warrior M20','warrior-m20',210),
  ('Nano Box','nano-box',220)
) AS v(name, slug, sort_order)
WHERE m.slug = 'dongfeng' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── DS Automobiles (slug: ds-automobiles) ────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('DS 3','ds-3',10),
  ('DS 3 Crossback','ds-3-crossback',20),
  ('DS 4','ds-4',30),
  ('DS 4 Crossback','ds-4-crossback',40),
  ('DS 5','ds-5',50),
  ('DS 5LS','ds-5ls',60),
  ('DS 6','ds-6',70),
  ('DS 7','ds-7',80),
  ('DS 7 Crossback','ds-7-crossback',90),
  ('DS 9','ds-9',100),
  ('DS N8','ds-n8',110)
) AS v(name, slug, sort_order)
WHERE m.slug = 'ds-automobiles' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Elaris (slug: elaris) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Beo','beo',10),
  ('Dyo','dyo',20),
  ('Finn','finn',30),
  ('Jaco','jaco',40),
  ('Leo','leo',50),
  ('Pio','pio',60),
  ('Rex','rex',70),
  ('YoYo','yoyo',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'elaris' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Ferrari (slug: ferrari) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('125 S','125-s',10),
  ('166 Inter','166-inter',20),
  ('195 Inter','195-inter',30),
  ('212 Inter','212-inter',40),
  ('250 GT','250-gt',50),
  ('250 GTO','250-gto',60),
  ('275 GTB','275-gtb',70),
  ('288 GTO','288-gto',80),
  ('308 GTB','308-gtb',90),
  ('308 GTS','308-gts',100),
  ('328 GTB','328-gtb',110),
  ('328 GTS','328-gts',120),
  ('348','348',130),
  ('360 Modena','360-modena',140),
  ('360 Spider','360-spider',150),
  ('360 Challenge Stradale','360-challenge-stradale',160),
  ('430 Scuderia','430-scuderia',170),
  ('458 Italia','458-italia',180),
  ('458 Spider','458-spider',190),
  ('458 Speciale','458-speciale',200),
  ('488 GTB','488-gtb',210),
  ('488 Spider','488-spider',220),
  ('488 Pista','488-pista',230),
  ('512 BB','512-bb',240),
  ('512 TR','512-tr',250),
  ('512 M','512-m',260),
  ('550 Maranello','550-maranello',270),
  ('575M Maranello','575m-maranello',280),
  ('599 GTB Fiorano','599-gtb-fiorano',290),
  ('612 Scaglietti','612-scaglietti',300),
  ('California','california',310),
  ('California T','california-t',320),
  ('F8 Tributo','f8-tributo',330),
  ('F8 Spider','f8-spider',340),
  ('LaFerrari','laferrari',350),
  ('Enzo','enzo',360),
  ('Roma','roma',370),
  ('Portofino','portofino',380),
  ('SF90 Stradale','sf90-stradale',390),
  ('SF90 Spider','sf90-spider',400),
  ('812 Superfast','812-superfast',410),
  ('812 GTS','812-gts',420),
  ('Purosangue','purosangue',430),
  ('Daytona SP3','daytona-sp3',440),
  ('Monza SP1','monza-sp1',450),
  ('Monza SP2','monza-sp2',460),
  ('F40','f40',470),
  ('F50','f50',480)
) AS v(name, slug, sort_order)
WHERE m.slug = 'ferrari' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Fiat (slug: fiat) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('124','124',10),
  ('125','125',20),
  ('126','126',30),
  ('127','127',40),
  ('128','128',50),
  ('130','130',60),
  ('131','131',70),
  ('132','132',80),
  ('133','133',90),
  ('147','147',100),
  ('1500','1500',110),
  ('1800','1800',120),
  ('1900','1900',130),
  ('500','500',140),
  ('500L','500l',150),
  ('500X','500x',160),
  ('600','600',170),
  ('850','850',180),
  ('Albea','albea',190),
  ('Barchetta','barchetta',200),
  ('Brava','brava',210),
  ('Bravo','bravo',220),
  ('Cinquecento','cinquecento',230),
  ('Croma','croma',240),
  ('Dino','dino',250),
  ('Doblo','doblo',260),
  ('Freemont','freemont',270),
  ('Grande Punto','grande-punto',280),
  ('Idea','idea',290),
  ('Linea','linea',300),
  ('Marea','marea',310),
  ('Multipla','multipla',320),
  ('Palio','palio',330),
  ('Panda','panda',340),
  ('Punto','punto',350),
  ('Qubo','qubo',360),
  ('Regata','regata',370),
  ('Ritmo','ritmo',380),
  ('Scudo','scudo',390),
  ('Sedici','sedici',400),
  ('Seicento','seicento',410),
  ('Stilo','stilo',420),
  ('Strada','strada',430),
  ('Talento','talento',440),
  ('Tempra','tempra',450),
  ('Tipo','tipo',460),
  ('Ulysse','ulysse',470),
  ('Uno','uno',480),
  ('X1/9','x1-9',490)
) AS v(name, slug, sort_order)
WHERE m.slug = 'fiat' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Fisker (slug: fisker) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Karma','karma',10),
  ('Surf','surf',20),
  ('Atlantic','atlantic',30),
  ('Emotion','emotion',40),
  ('Ocean','ocean',50),
  ('Pear','pear',60),
  ('Ronin','ronin',70),
  ('Alaska','alaska',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'fisker' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Ford (slug: ford) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aerostar','aerostar',10),
  ('Aspire','aspire',20),
  ('B-Max','b-max',30),
  ('Bronco','bronco',40),
  ('Bronco Sport','bronco-sport',50),
  ('C-Max','c-max',60),
  ('Capri','capri',70),
  ('Consul','consul',80),
  ('Contour','contour',90),
  ('Cortina','cortina',100),
  ('Cougar','cougar',110),
  ('Courier','courier',120),
  ('Crown Victoria','crown-victoria',130),
  ('EcoSport','ecosport',140),
  ('Edge','edge',150),
  ('Escape','escape',160),
  ('Escort','escort',170),
  ('Excursion','excursion',180),
  ('Expedition','expedition',190),
  ('Explorer','explorer',200),
  ('F-100','f-100',210),
  ('F-150','f-150',220),
  ('F-250','f-250',230),
  ('F-350','f-350',240),
  ('F-450','f-450',250),
  ('F-550','f-550',260),
  ('Fairlane','fairlane',270),
  ('Falcon','falcon',280),
  ('Fiesta','fiesta',290),
  ('Five Hundred','five-hundred',300),
  ('Flex','flex',310),
  ('Focus','focus',320),
  ('Freestar','freestar',330),
  ('Freestyle','freestyle',340),
  ('Fusion','fusion',350),
  ('Galaxy','galaxy',360),
  ('Granada','granada',370),
  ('GT','gt',380),
  ('Ka','ka',390),
  ('Kuga','kuga',400),
  ('Maverick','maverick',410),
  ('Mondeo','mondeo',420),
  ('Mustang','mustang',430),
  ('Orion','orion',440),
  ('Probe','probe',450),
  ('Puma','puma',460),
  ('Ranger','ranger',470),
  ('S-Max','s-max',480),
  ('Scorpio','scorpio',490),
  ('Sierra','sierra',500),
  ('Taunus','taunus',510),
  ('Tempo','tempo',520),
  ('Thunderbird','thunderbird',530),
  ('Tourneo','tourneo',540),
  ('Transit','transit',550),
  ('Transit Connect','transit-connect',560),
  ('Windstar','windstar',570)
) AS v(name, slug, sort_order)
WHERE m.slug = 'ford' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Forthing (slug: forthing) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('T5','t5',10),
  ('T5 Evo','t5-evo',20),
  ('T5L','t5l',30),
  ('SX6','sx6',40),
  ('M4','m4',50),
  ('M5','m5',60),
  ('Lingzhi','lingzhi',70),
  ('CM7','cm7',80),
  ('Friday','friday',90),
  ('S50','s50',100),
  ('S60 EV','s60-ev',110)
) AS v(name, slug, sort_order)
WHERE m.slug = 'forthing' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Foton (slug: foton) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aumark','aumark',10),
  ('Auman','auman',20),
  ('Tunland','tunland',30),
  ('Tunland G7','tunland-g7',40),
  ('Tunland V9','tunland-v9',50),
  ('Tunland V7','tunland-v7',60),
  ('Sauvana','sauvana',70),
  ('Toano','toano',80),
  ('View','view',90),
  ('View CS2','view-cs2',100),
  ('View CS5','view-cs5',110),
  ('Gratour ix5','gratour-ix5',120),
  ('Gratour ix7','gratour-ix7',130),
  ('Midi','midi',140),
  ('Sup','sup',150),
  ('Saga','saga',160),
  ('Thunder','thunder',170),
  ('Mars 7','mars-7',180),
  ('Mars 9','mars-9',190)
) AS v(name, slug, sort_order)
WHERE m.slug = 'foton' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Geely (slug: geely) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('CK','ck',10),
  ('CK2','ck2',20),
  ('LC (Panda)','lc-panda',30),
  ('GX2','gx2',40),
  ('GC2','gc2',50),
  ('GC5','gc5',60),
  ('GC6','gc6',70),
  ('Emgrand','emgrand',80),
  ('Emgrand EC7','emgrand-ec7',90),
  ('Emgrand EC8','emgrand-ec8',100),
  ('Emgrand X7','emgrand-x7',110),
  ('Emgrand GS','emgrand-gs',120),
  ('Vision','vision',130),
  ('Vision X3','vision-x3',140),
  ('Vision X6','vision-x6',150),
  ('Boyue','boyue',160),
  ('Binyue','binyue',170),
  ('Borui','borui',180),
  ('Binrui','binrui',190),
  ('Coolray','coolray',200),
  ('Atlas','atlas',210),
  ('Azkarra','azkarra',220),
  ('Okavango','okavango',230),
  ('Geometry A','geometry-a',240),
  ('Geometry C','geometry-c',250),
  ('Preface','preface',260),
  ('Monjaro','monjaro',270),
  ('Tugella','tugella',280),
  ('Haoyue','haoyue',290),
  ('Panda Mini','panda-mini',300)
) AS v(name, slug, sort_order)
WHERE m.slug = 'geely' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Genesis (slug: genesis) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('G70','g70',10),
  ('G80','g80',20),
  ('G90','g90',30),
  ('GV60','gv60',40),
  ('GV70','gv70',50),
  ('GV80','gv80',60),
  ('Electrified G80','electrified-g80',70),
  ('Electrified GV70','electrified-gv70',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'genesis' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── GMC (slug: gmc) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Acadia','acadia',10),
  ('Caballero','caballero',20),
  ('Canyon','canyon',30),
  ('Envoy','envoy',40),
  ('Jimmy','jimmy',50),
  ('Safari','safari',60),
  ('Savana','savana',70),
  ('Sierra','sierra',80),
  ('Sonoma','sonoma',90),
  ('Sprint','sprint',100),
  ('Suburban','suburban',110),
  ('Syclone','syclone',120),
  ('Terrain','terrain',130),
  ('Typhoon','typhoon',140),
  ('Vandura','vandura',150),
  ('Yukon','yukon',160),
  ('Yukon XL','yukon-xl',170),
  ('Hummer EV Pickup','hummer-ev-pickup',180),
  ('Hummer EV SUV','hummer-ev-suv',190)
) AS v(name, slug, sort_order)
WHERE m.slug = 'gmc' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Gonow (slug: gonow) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aoosed GX5','aoosed-gx5',10),
  ('Aoosed GX6','aoosed-gx6',20),
  ('Aoosed GX7','aoosed-gx7',30),
  ('GX6','gx6',40),
  ('GA200','ga200',50),
  ('GA300','ga300',60),
  ('GP150','gp150',70),
  ('GP200','gp200',80),
  ('Troy 1000','troy-1000',90),
  ('Troy 500','troy-500',100),
  ('Way V1','way-v1',110),
  ('Way V2','way-v2',120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'gonow' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Great Wall (slug: great-wall) ────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Coolbear','coolbear',10),
  ('Deer','deer',20),
  ('Florid','florid',30),
  ('Hover','hover',40),
  ('Hover H3','hover-h3',50),
  ('Hover H5','hover-h5',60),
  ('Hover H6','hover-h6',70),
  ('Hover M1','hover-m1',80),
  ('Hover M2','hover-m2',90),
  ('Hover M4','hover-m4',100),
  ('Haval H1','haval-h1',110),
  ('Haval H2','haval-h2',120),
  ('Haval H2s','haval-h2s',130),
  ('Haval H4','haval-h4',140),
  ('Haval H5','haval-h5',150),
  ('Haval H6','haval-h6',160),
  ('Haval H7','haval-h7',170),
  ('Haval H8','haval-h8',180),
  ('Haval H9','haval-h9',190),
  ('Steed','steed',200),
  ('Steed 5','steed-5',210),
  ('Steed 6','steed-6',220),
  ('Voleex C10','voleex-c10',230),
  ('Voleex C20','voleex-c20',240),
  ('Voleex C30','voleex-c30',250),
  ('Voleex C50','voleex-c50',260),
  ('Wingle','wingle',270),
  ('Wingle 3','wingle-3',280),
  ('Wingle 5','wingle-5',290),
  ('Wingle 7','wingle-7',300),
  ('Ora Good Cat','ora-good-cat',310),
  ('Ora Funky Cat','ora-funky-cat',320),
  ('Ora Black Cat','ora-black-cat',330),
  ('Tank 300','tank-300',340),
  ('Tank 500','tank-500',350)
) AS v(name, slug, sort_order)
WHERE m.slug = 'great-wall' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── GWM (slug: gwm) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Ora 03 (Funky Cat)','ora-03-funky-cat',10),
  ('Ora 07 (Lightning Cat)','ora-07-lightning-cat',20),
  ('Haval H6','haval-h6',30),
  ('Haval H9','haval-h9',40),
  ('Haval Jolion','haval-jolion',50),
  ('Tank 300','tank-300',60),
  ('Tank 500','tank-500',70),
  ('Tank 700','tank-700',80),
  ('Poer','poer',90),
  ('Poer King Kong','poer-king-kong',100),
  ('Cannon','cannon',110),
  ('Cannon Alpha','cannon-alpha',120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'gwm' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Holden (slug: holden) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Adventra','adventra',10),
  ('Apollo','apollo',20),
  ('Astra','astra',30),
  ('Barina','barina',40),
  ('Berlina','berlina',50),
  ('Brougham','brougham',60),
  ('Calais','calais',70),
  ('Camira','camira',80),
  ('Caprice','caprice',90),
  ('Captiva','captiva',100),
  ('Cascada','cascada',110),
  ('Colorado','colorado',120),
  ('Combo','combo',130),
  ('Commodore','commodore',140),
  ('Cruze','cruze',150),
  ('Drover','drover',160),
  ('Epica','epica',170),
  ('Equinox','equinox',180),
  ('Frontera','frontera',190),
  ('Gemini','gemini',200),
  ('HQ','hq',210),
  ('HZ','hz',220),
  ('Jackaroo','jackaroo',230),
  ('Kingswood','kingswood',240),
  ('Malibu','malibu',250),
  ('Monaro','monaro',260),
  ('Nova','nova',270),
  ('Rodeo','rodeo',280),
  ('Spark','spark',290),
  ('Statesman','statesman',300),
  ('Suburban','suburban',310),
  ('Tigra','tigra',320),
  ('Torana','torana',330),
  ('Trax','trax',340),
  ('Ute','ute',350),
  ('Vectra','vectra',360),
  ('Viva','viva',370),
  ('Volt','volt',380),
  ('Zafira','zafira',390)
) AS v(name, slug, sort_order)
WHERE m.slug = 'holden' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Honda (slug: honda) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Accord','accord',10),
  ('Acty','acty',20),
  ('Airwave','airwave',30),
  ('Ascot','ascot',40),
  ('Avancier','avancier',50),
  ('Ballade','ballade',60),
  ('Beat','beat',70),
  ('Brio','brio',80),
  ('City','city',90),
  ('Civic','civic',100),
  ('Clarity','clarity',110),
  ('Concerto','concerto',120),
  ('CR-V','cr-v',130),
  ('CR-X','cr-x',140),
  ('CR-Z','cr-z',150),
  ('Crosstour','crosstour',160),
  ('Element','element',170),
  ('Elysion','elysion',180),
  ('Fit','fit',190),
  ('Fit Shuttle','fit-shuttle',200),
  ('Freed','freed',210),
  ('HR-V','hr-v',220),
  ('Insight','insight',230),
  ('Inspire','inspire',240),
  ('Integra','integra',250),
  ('Jazz','jazz',260),
  ('Lagreat','lagreat',270),
  ('Legend','legend',280),
  ('Life','life',290),
  ('Mobilio','mobilio',300),
  ('N-Box','n-box',310),
  ('N-One','n-one',320),
  ('N-WGN','n-wgn',330),
  ('NSX','nsx',340),
  ('Odyssey','odyssey',350),
  ('Passport','passport',360),
  ('Pilot','pilot',370),
  ('Prelude','prelude',380),
  ('Ridgeline','ridgeline',390),
  ('S2000','s2000',400),
  ('S500','s500',410),
  ('S600','s600',420),
  ('S660','s660',430),
  ('Shuttle','shuttle',440),
  ('Stepwgn','stepwgn',450),
  ('Stream','stream',460),
  ('Today','today',470),
  ('Torneo','torneo',480),
  ('Vezel','vezel',490),
  ('Z','z',500),
  ('e:NS1','ens1',510),
  ('e:NP1','enp1',520)
) AS v(name, slug, sort_order)
WHERE m.slug = 'honda' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Hongqi (slug: honqi) ─────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('H5','h5',10),
  ('H7','h7',20),
  ('H9','h9',30),
  ('HS3','hs3',40),
  ('HS5','hs5',50),
  ('HS7','hs7',60),
  ('E-HS3','e-hs3',70),
  ('E-HS9','e-hs9',80),
  ('E-QM5','e-qm5',90),
  ('L5','l5',100),
  ('L7','l7',110),
  ('L9','l9',120),
  ('HQ9','hq9',130),
  ('Guoya','guoya',140),
  ('Guoyao','guoyao',150),
  ('Guoli','guoli',160),
  ('E001','e001',170),
  ('E202','e202',180)
) AS v(name, slug, sort_order)
WHERE m.slug = 'honqi' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Hummer (slug: hummer) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('H1','h1',10),
  ('H2','h2',20),
  ('H2 SUT','h2-sut',30),
  ('H3','h3',40),
  ('H3T','h3t',50),
  ('EV Pickup','ev-pickup',60),
  ('EV SUV','ev-suv',70)
) AS v(name, slug, sort_order)
WHERE m.slug = 'hummer' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Hyundai (slug: hyundai) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Accent','accent',10),
  ('Atos','atos',20),
  ('Azera','azera',30),
  ('Bayon','bayon',40),
  ('Coupe','coupe',50),
  ('Creta','creta',60),
  ('Elantra','elantra',70),
  ('Entourage','entourage',80),
  ('Equus','equus',90),
  ('Excel','excel',100),
  ('Galloper','galloper',110),
  ('Genesis','genesis',120),
  ('Getz','getz',130),
  ('Grandeur','grandeur',140),
  ('H-1','h-1',150),
  ('H100','h100',160),
  ('H200','h200',170),
  ('i10','i10',180),
  ('i20','i20',190),
  ('i30','i30',200),
  ('i40','i40',210),
  ('Ioniq','ioniq',220),
  ('Ioniq 5','ioniq-5',230),
  ('Ioniq 6','ioniq-6',240),
  ('Ioniq 9','ioniq-9',250),
  ('ix20','ix20',260),
  ('ix35','ix35',270),
  ('Kona','kona',280),
  ('Lantra','lantra',290),
  ('Matrix','matrix',300),
  ('Nexo','nexo',310),
  ('Palisade','palisade',320),
  ('Pony','pony',330),
  ('Santa Fe','santa-fe',340),
  ('Santamo','santamo',350),
  ('Scoupe','scoupe',360),
  ('Sonata','sonata',370),
  ('Starex','starex',380),
  ('Terracan','terracan',390),
  ('Trajet','trajet',400),
  ('Tucson','tucson',410),
  ('Veloster','veloster',420),
  ('Veracruz','veracruz',430),
  ('Venue','venue',440),
  ('XG 30','xg-30',450),
  ('XG 350','xg-350',460)
) AS v(name, slug, sort_order)
WHERE m.slug = 'hyundai' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── INEOS (slug: ineos) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Grenadier','grenadier',10),
  ('Grenadier Quartermaster','grenadier-quartermaster',20),
  ('Fusilier','fusilier',30)
) AS v(name, slug, sort_order)
WHERE m.slug = 'ineos' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Infiniti (slug: infiniti) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('EX','ex',10),
  ('FX','fx',20),
  ('G20','g20',30),
  ('G25','g25',40),
  ('G35','g35',50),
  ('G37','g37',60),
  ('I30','i30',70),
  ('I35','i35',80),
  ('J30','j30',90),
  ('JX35','jx35',100),
  ('M30','m30',110),
  ('M35','m35',120),
  ('M37','m37',130),
  ('M45','m45',140),
  ('M56','m56',150),
  ('Q30','q30',160),
  ('Q40','q40',170),
  ('Q45','q45',180),
  ('Q50','q50',190),
  ('Q60','q60',200),
  ('Q70','q70',210),
  ('QX30','qx30',220),
  ('QX4','qx4',230),
  ('QX50','qx50',240),
  ('QX55','qx55',250),
  ('QX56','qx56',260),
  ('QX60','qx60',270),
  ('QX70','qx70',280),
  ('QX80','qx80',290)
) AS v(name, slug, sort_order)
WHERE m.slug = 'infiniti' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Isuzu (slug: isuzu) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Amigo','amigo',10),
  ('Axiom','axiom',20),
  ('Ascender','ascender',30),
  ('Bighorn','bighorn',40),
  ('D-Max','d-max',50),
  ('Elf','elf',60),
  ('Fargo','fargo',70),
  ('Faster','faster',80),
  ('Filly','filly',90),
  ('Forward','forward',100),
  ('Gemini','gemini',110),
  ('Hombre','hombre',120),
  ('Impulse','impulse',130),
  ('KB','kb',140),
  ('Midi','midi',150),
  ('MU','mu',160),
  ('MU-X','mu-x',170),
  ('Piazza','piazza',180),
  ('Rodeo','rodeo',190),
  ('Stylus','stylus',200),
  ('Trooper','trooper',210),
  ('VehiCROSS','vehicross',220),
  ('Wizard','wizard',230),
  ('Panther','panther',240)
) AS v(name, slug, sort_order)
WHERE m.slug = 'isuzu' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── JAC (slug: jac) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('A5','a5',10),
  ('A60','a60',20),
  ('S2','s2',30),
  ('S3','s3',40),
  ('S4','s4',50),
  ('S5','s5',60),
  ('S7','s7',70),
  ('JS2','js2',80),
  ('JS3','js3',90),
  ('JS4','js4',100),
  ('JS6','js6',110),
  ('J2','j2',120),
  ('J3','j3',130),
  ('J4','j4',140),
  ('J5','j5',150),
  ('J6','j6',160),
  ('Refine S3','refine-s3',170),
  ('Refine S4','refine-s4',180),
  ('Refine S5','refine-s5',190),
  ('Refine S7','refine-s7',200),
  ('T6','t6',210),
  ('T8','t8',220),
  ('T8 Pro','t8-pro',230),
  ('T9','t9',240),
  ('iEV6E','iev6e',250),
  ('iEV7S','iev7s',260),
  ('iEVS4','ievs4',270),
  ('Sehol A5','sehol-a5',280),
  ('Sehol E10X','sehol-e10x',290),
  ('Sehol E40X','sehol-e40x',300),
  ('Sehol QX','sehol-qx',310)
) AS v(name, slug, sort_order)
WHERE m.slug = 'jac' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Jaguar (slug: jaguar) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('E-Pace','e-pace',10),
  ('F-Pace','f-pace',20),
  ('F-Type','f-type',30),
  ('I-Pace','i-pace',40),
  ('S-Type','s-type',50),
  ('X-Type','x-type',60),
  ('XE','xe',70),
  ('XF','xf',80),
  ('XJ','xj',90),
  ('XJL','xjl',100),
  ('XK','xk',110),
  ('XKR','xkr',120),
  ('E-Type','e-type',130),
  ('Mark I','mark-i',140),
  ('Mark II','mark-ii',150),
  ('Mark X','mark-x',160),
  ('420','420',170),
  ('420G','420g',180),
  ('Daimler Double Six','daimler-double-six',190),
  ('XJS','xjs',200)
) AS v(name, slug, sort_order)
WHERE m.slug = 'jaguar' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Jeep (slug: jeep) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('CJ-2A','cj-2a',10),
  ('CJ-3A','cj-3a',20),
  ('CJ-3B','cj-3b',30),
  ('CJ-5','cj-5',40),
  ('CJ-6','cj-6',50),
  ('CJ-7','cj-7',60),
  ('CJ-8','cj-8',70),
  ('Cherokee','cherokee',80),
  ('Grand Cherokee','grand-cherokee',90),
  ('Wagoneer','wagoneer',100),
  ('Grand Wagoneer','grand-wagoneer',110),
  ('Compass','compass',120),
  ('Commander','commander',130),
  ('Gladiator','gladiator',140),
  ('Liberty','liberty',150),
  ('Patriot','patriot',160),
  ('Renegade','renegade',170),
  ('Wrangler','wrangler',180),
  ('Avenger','avenger',190),
  ('Recon','recon',200),
  ('Willys','willys',210),
  ('Jeepster','jeepster',220),
  ('Forward Control','forward-control',230),
  ('Scrambler','scrambler',240)
) AS v(name, slug, sort_order)
WHERE m.slug = 'jeep' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Kia (slug: kia) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Avella','avella',10),
  ('Besta','besta',20),
  ('Borrego','borrego',30),
  ('Carens','carens',40),
  ('Carnival','carnival',50),
  ('Ceed','ceed',60),
  ('Cerato','cerato',70),
  ('Clarus','clarus',80),
  ('Cadenza','cadenza',90),
  ('Elan','elan',100),
  ('Enterprise','enterprise',110),
  ('EV3','ev3',120),
  ('EV4','ev4',130),
  ('EV5','ev5',140),
  ('EV6','ev6',150),
  ('EV9','ev9',160),
  ('Forte','forte',170),
  ('Joice','joice',180),
  ('K3','k3',190),
  ('K4','k4',200),
  ('K5','k5',210),
  ('K7','k7',220),
  ('K8','k8',230),
  ('Lotze','lotze',240),
  ('Magentis','magentis',250),
  ('Mentor','mentor',260),
  ('Mohave','mohave',270),
  ('Morning','morning',280),
  ('Niro','niro',290),
  ('Opirus','opirus',300),
  ('Optima','optima',310),
  ('Picanto','picanto',320),
  ('Potentia','potentia',330),
  ('Pride','pride',340),
  ('Ray','ray',350),
  ('Rio','rio',360),
  ('Rondo','rondo',370),
  ('Sephia','sephia',380),
  ('Shuma','shuma',390),
  ('Sorento','sorento',400),
  ('Soul','soul',410),
  ('Spectra','spectra',420),
  ('Sportage','sportage',430),
  ('Stinger','stinger',440),
  ('Stonic','stonic',450),
  ('Telluride','telluride',460),
  ('Towner','towner',470),
  ('Venga','venga',480),
  ('XCeed','xceed',490)
) AS v(name, slug, sort_order)
WHERE m.slug = 'kia' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Koenigsegg (slug: konigsegg) ─────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('CC8S','cc8s',10),
  ('CCR','ccr',20),
  ('CCX','ccx',30),
  ('CCXR','ccxr',40),
  ('Agera','agera',50),
  ('Agera R','agera-r',60),
  ('Agera RS','agera-rs',70),
  ('Regera','regera',80),
  ('Jesko','jesko',90),
  ('Jesko Absolut','jesko-absolut',100),
  ('Gemera','gemera',110),
  ('One:1','one1',120),
  ('CC850','cc850',130)
) AS v(name, slug, sort_order)
WHERE m.slug = 'konigsegg' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Lada (slug: lada) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('1200','1200',10),
  ('1300','1300',20),
  ('1500','1500',30),
  ('1600','1600',40),
  ('2101','2101',50),
  ('2102','2102',60),
  ('2103','2103',70),
  ('2104','2104',80),
  ('2105','2105',90),
  ('2106','2106',100),
  ('2107','2107',110),
  ('Samara','samara',120),
  ('Samara 2','samara-2',130),
  ('Niva','niva',140),
  ('Niva Legend','niva-legend',150),
  ('Niva Travel','niva-travel',160),
  ('Granta','granta',170),
  ('Kalina','kalina',180),
  ('Priora','priora',190),
  ('Vesta','vesta',200),
  ('Largus','largus',210),
  ('XRAY','xray',220),
  ('Oka','oka',230),
  ('Revolution','revolution',240),
  ('Tarzan','tarzan',250)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lada' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Lamborghini (slug: lamborghini) ──────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('350 GT','350-gt',10),
  ('400 GT','400-gt',20),
  ('Espada','espada',30),
  ('Islero','islero',40),
  ('Jarama','jarama',50),
  ('Urraco','urraco',60),
  ('Silhouette','silhouette',70),
  ('Jalpa','jalpa',80),
  ('Miura','miura',90),
  ('Countach','countach',100),
  ('Diablo','diablo',110),
  ('Murcielago','murcielago',120),
  ('Gallardo','gallardo',130),
  ('Aventador','aventador',140),
  ('Huracan','huracan',150),
  ('Revuelto','revuelto',160),
  ('Urus','urus',170),
  ('Centenario','centenario',180),
  ('Sesto Elemento','sesto-elemento',190),
  ('Veneno','veneno',200),
  ('Sian','sian',210),
  ('Reventon','reventon',220),
  ('SC18 Alston','sc18-alston',230),
  ('Essenza SCV12','essenza-scv12',240),
  ('Countach LPI 800-4','countach-lpi-800-4',250)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lamborghini' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Lancia (slug: lancia) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Appia','appia',10),
  ('Ardea','ardea',20),
  ('Aurelia','aurelia',30),
  ('Beta','beta',40),
  ('Dedra','dedra',50),
  ('Delta','delta',60),
  ('Dilambda','dilambda',70),
  ('Flaminia','flaminia',80),
  ('Flavia','flavia',90),
  ('Fulvia','fulvia',100),
  ('Gamma','gamma',110),
  ('Kappa','kappa',120),
  ('Lambda','lambda',130),
  ('Lybra','lybra',140),
  ('Montecarlo','montecarlo',150),
  ('Musa','musa',160),
  ('Phedra','phedra',170),
  ('Prisma','prisma',180),
  ('Stratos','stratos',190),
  ('Thema','thema',200),
  ('Thesis','thesis',210),
  ('Trevi','trevi',220),
  ('Voyager','voyager',230),
  ('Ypsilon','ypsilon',240),
  ('Zeta','zeta',250)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lancia' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Land Rover (slug: land-rover) ────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Defender','defender',10),
  ('Discovery','discovery',20),
  ('Discovery Sport','discovery-sport',30),
  ('Freelander','freelander',40),
  ('Range Rover','range-rover',50),
  ('Range Rover Classic','range-rover-classic',60),
  ('Range Rover Sport','range-rover-sport',70),
  ('Range Rover Evoque','range-rover-evoque',80),
  ('Range Rover Velar','range-rover-velar',90),
  ('Series I','series-i',100),
  ('Series II','series-ii',110),
  ('Series III','series-iii',120),
  ('Forward Control','forward-control',130),
  ('Lightweight','lightweight',140),
  ('Santana','santana',150),
  ('Range Rover L322','range-rover-l322',160),
  ('Range Rover L405','range-rover-l405',170),
  ('Range Rover L460','range-rover-l460',180)
) AS v(name, slug, sort_order)
WHERE m.slug = 'land-rover' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Leapmotor (slug: leapmotor) ──────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('S01','s01',10),
  ('S03','s03',20),
  ('C01','c01',30),
  ('C10','c10',40),
  ('C11','c11',50),
  ('T03','t03',60),
  ('B10','b10',70),
  ('B11','b11',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'leapmotor' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Lexus (slug: lexus) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('CT','ct',10),
  ('ES','es',20),
  ('GS','gs',30),
  ('HS','hs',40),
  ('IS','is',50),
  ('LC','lc',60),
  ('LFA','lfa',70),
  ('LM','lm',80),
  ('LS','ls',90),
  ('LX','lx',100),
  ('NX','nx',110),
  ('RC','rc',120),
  ('RX','rx',130),
  ('SC','sc',140),
  ('TX','tx',150),
  ('UX','ux',160),
  ('LBX','lbx',170),
  ('GX','gx',180),
  ('RZ','rz',190)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lexus' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Ligier (slug: ligier) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Ambra','ambra',10),
  ('Be Up','be-up',20),
  ('Be Two','be-two',30),
  ('Be Sun','be-sun',40),
  ('Flex','flex',50),
  ('IXO','ixo',60),
  ('JS50','js50',70),
  ('JS50L','js50l',80),
  ('JS60','js60',90),
  ('JSRC','jsrc',100),
  ('Myli','myli',110),
  ('Nova','nova',120),
  ('Optima','optima',130),
  ('Pulse','pulse',140),
  ('X-Too','x-too',150),
  ('X-Too R','x-too-r',160),
  ('X-Too RS','x-too-rs',170),
  ('X-Too Max','x-too-max',180)
) AS v(name, slug, sort_order)
WHERE m.slug = 'ligier' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Lincoln (slug: lincoln) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aviator','aviator',10),
  ('Blackwood','blackwood',20),
  ('Capri','capri',30),
  ('Continental','continental',40),
  ('Corsair','corsair',50),
  ('LS','ls',60),
  ('Mark LT','mark-lt',70),
  ('Mark VII','mark-vii',80),
  ('Mark VIII','mark-viii',90),
  ('MKC','mkc',100),
  ('MKS','mks',110),
  ('MKT','mkt',120),
  ('MKX','mkx',130),
  ('MKZ','mkz',140),
  ('Navigator','navigator',150),
  ('Nautilus','nautilus',160),
  ('Premiere','premiere',170),
  ('Town Car','town-car',180),
  ('Versailles','versailles',190),
  ('Zephyr','zephyr',200)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lincoln' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Lotus (slug: lotus) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Elan','elan',10),
  ('Elise','elise',20),
  ('Elite','elite',30),
  ('Eclat','eclat',40),
  ('Esprit','esprit',50),
  ('Europa','europa',60),
  ('Evora','evora',70),
  ('Exige','exige',80),
  ('Emira','emira',90),
  ('Eletre','eletre',100),
  ('Emeya','emeya',110),
  ('Seven','seven',120),
  ('Eleven','eleven',130),
  ('Carlton','carlton',140),
  ('Omega','omega',150),
  ('2-Eleven','2-eleven',160),
  ('3-Eleven','3-eleven',170),
  ('Elan M100','elan-m100',180),
  ('Elite Type 75','elite-type-75',190),
  ('Elite Type 83','elite-type-83',200)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lotus' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Lucid (slug: lucid) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Air','air',10),
  ('Air Pure','air-pure',20),
  ('Air Touring','air-touring',30),
  ('Air Grand Touring','air-grand-touring',40),
  ('Air Sapphire','air-sapphire',50),
  ('Gravity','gravity',60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lucid' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Lynk & Co (slug: lynk-co) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('01','01',10),
  ('02','02',20),
  ('03','03',30),
  ('05','05',40),
  ('06','06',50),
  ('07','07',60),
  ('08','08',70),
  ('09','09',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'lynk-co' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Mahindra (slug: mahindra) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Alturas G4','alturas-g4',10),
  ('Armada','armada',20),
  ('Bolero','bolero',30),
  ('Bolero Neo','bolero-neo',40),
  ('Commander','commander',50),
  ('e2o','e2o',60),
  ('eVerito','everito',70),
  ('Genio','genio',80),
  ('Jeep CJ','jeep-cj',90),
  ('KUV100','kuv100',100),
  ('Logan','logan',110),
  ('Marazzo','marazzo',120),
  ('Maxximo','maxximo',130),
  ('Quanto','quanto',140),
  ('Scorpio','scorpio',150),
  ('Scorpio N','scorpio-n',160),
  ('Supro','supro',170),
  ('Thar','thar',180),
  ('TUV300','tuv300',190),
  ('Verito','verito',200),
  ('XUV300','xuv300',210),
  ('XUV400','xuv400',220),
  ('XUV500','xuv500',230),
  ('XUV700','xuv700',240),
  ('Xylo','xylo',250),
  ('Imperio','imperio',260),
  ('Major','major',270),
  ('Marshal','marshal',280)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mahindra' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Maserati (slug: maserati) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('3200 GT','3200-gt',10),
  ('Biturbo','biturbo',20),
  ('Bora','bora',30),
  ('Coupe','coupe',40),
  ('Ghibli','ghibli',50),
  ('GranCabrio','grancabrio',60),
  ('GranTurismo','granturismo',70),
  ('Grecale','grecale',80),
  ('Indy','indy',90),
  ('Karif','karif',100),
  ('Khamsin','khamsin',110),
  ('Levante','levante',120),
  ('MC12','mc12',130),
  ('MC20','mc20',140),
  ('Merak','merak',150),
  ('Quattroporte','quattroporte',160),
  ('Shamal','shamal',170),
  ('Spyder','spyder',180),
  ('Kyalami','kyalami',190),
  ('Mexico','mexico',200),
  ('Mistral','mistral',210),
  ('Sebring','sebring',220),
  ('430','430',230),
  ('222','222',240),
  ('228','228',250),
  ('4200 GT','4200-gt',260)
) AS v(name, slug, sort_order)
WHERE m.slug = 'maserati' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Maxus (slug: maxus) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('D20','d20',10),
  ('D60','d60',20),
  ('D90','d90',30),
  ('D90 Pro','d90-pro',40),
  ('Euniq 5','euniq-5',50),
  ('Euniq 6','euniq-6',60),
  ('G10','g10',70),
  ('G20','g20',80),
  ('G50','g50',90),
  ('MIFA 5','mifa-5',100),
  ('MIFA 7','mifa-7',110),
  ('MIFA 9','mifa-9',120),
  ('T60','t60',130),
  ('T70','t70',140),
  ('T90','t90',150),
  ('T90 EV','t90-ev',160),
  ('V80','v80',170),
  ('V90','v90',180),
  ('Deliver 3','deliver-3',190),
  ('Deliver 5','deliver-5',200),
  ('Deliver 7','deliver-7',210),
  ('Deliver 9','deliver-9',220),
  ('eDeliver 3','edeliver-3',230),
  ('eDeliver 5','edeliver-5',240),
  ('eDeliver 7','edeliver-7',250),
  ('eDeliver 9','edeliver-9',260)
) AS v(name, slug, sort_order)
WHERE m.slug = 'maxus' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Maybach (slug: maybach) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('57','57',10),
  ('57 S','57-s',20),
  ('62','62',30),
  ('62 S','62-s',40),
  ('Landaulet','landaulet',50),
  ('Maybach S-Class','maybach-s-class',60),
  ('Maybach GLS','maybach-gls',70),
  ('Maybach EQS SUV','maybach-eqs-suv',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'maybach' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Mazda (slug: mazda) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('121','121',10),
  ('2','2',20),
  ('3','3',30),
  ('323','323',40),
  ('5','5',50),
  ('6','6',60),
  ('626','626',70),
  ('818','818',80),
  ('929','929',90),
  ('Allegro','allegro',100),
  ('AZ-1','az-1',110),
  ('AZ-Offroad','az-offroad',120),
  ('AZ-Wagon','az-wagon',130),
  ('B-Series','b-series',140),
  ('BT-50','bt-50',150),
  ('Capella','capella',160),
  ('Carol','carol',170),
  ('Cosmo','cosmo',180),
  ('CX-3','cx-3',190),
  ('CX-30','cx-30',200),
  ('CX-4','cx-4',210),
  ('CX-5','cx-5',220),
  ('CX-50','cx-50',230),
  ('CX-60','cx-60',240),
  ('CX-70','cx-70',250),
  ('CX-80','cx-80',260),
  ('CX-90','cx-90',270),
  ('Demio','demio',280),
  ('Eunos 500','eunos-500',290),
  ('Eunos 800','eunos-800',300),
  ('Eunos Cosmo','eunos-cosmo',310),
  ('Familia','familia',320),
  ('Laputa','laputa',330),
  ('Lantis','lantis',340),
  ('Millenia','millenia',350),
  ('MPV','mpv',360),
  ('MX-3','mx-3',370),
  ('MX-5','mx-5',380),
  ('MX-6','mx-6',390),
  ('MX-30','mx-30',400),
  ('Navajo','navajo',410),
  ('Persona','persona',420),
  ('Premacy','premacy',430),
  ('Proceed','proceed',440),
  ('RX-2','rx-2',450),
  ('RX-3','rx-3',460),
  ('RX-4','rx-4',470),
  ('RX-7','rx-7',480),
  ('RX-8','rx-8',490),
  ('Sentia','sentia',500),
  ('Tribute','tribute',510),
  ('Verisa','verisa',520),
  ('Xedos 6','xedos-6',530),
  ('Xedos 9','xedos-9',540)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mazda' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── McLaren (slug: mclaren) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('F1','f1',10),
  ('MP4-12C','mp4-12c',20),
  ('650S','650s',30),
  ('675LT','675lt',40),
  ('570S','570s',50),
  ('570GT','570gt',60),
  ('600LT','600lt',70),
  ('620R','620r',80),
  ('720S','720s',90),
  ('750S','750s',100),
  ('540C','540c',110),
  ('Artura','artura',120),
  ('P1','p1',130),
  ('Senna','senna',140),
  ('Speedtail','speedtail',150),
  ('Elva','elva',160),
  ('Sabre','sabre',170),
  ('GT','gt',180),
  ('Solus GT','solus-gt',190)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mclaren' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Mercedes-Benz (slug: mercedes-benz) ──────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('190','190',10),
  ('A-Class','a-class',20),
  ('B-Class','b-class',30),
  ('C-Class','c-class',40),
  ('CL-Class','cl-class',50),
  ('CLA','cla',60),
  ('CLC','clc',70),
  ('CLE','cle',80),
  ('CLK','clk',90),
  ('CLS','cls',100),
  ('E-Class','e-class',110),
  ('EQE','eqe',120),
  ('EQS','eqs',130),
  ('EQB','eqb',140),
  ('EQC','eqc',150),
  ('EQA','eqa',160),
  ('EQV','eqv',170),
  ('G-Class','g-class',180),
  ('GL-Class','gl-class',190),
  ('GLA','gla',200),
  ('GLB','glb',210),
  ('GLC','glc',220),
  ('GLE','gle',230),
  ('GLK','glk',240),
  ('GLS','gls',250),
  ('ML','ml',260),
  ('R-Class','r-class',270),
  ('S-Class','s-class',280),
  ('SL','sl',290),
  ('SLC','slc',300),
  ('SLK','slk',310),
  ('SLR McLaren','slr-mclaren',320),
  ('SLS AMG','sls-amg',330),
  ('Sprinter','sprinter',340),
  ('V-Class','v-class',350),
  ('Vaneo','vaneo',360),
  ('Viano','viano',370),
  ('Vito','vito',380),
  ('X-Class','x-class',390),
  ('AMG GT','amg-gt',400),
  ('Maybach S-Class','maybach-s-class',410),
  ('Maybach GLS','maybach-gls',420),
  ('Maybach EQS SUV','maybach-eqs-suv',430)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mercedes-benz' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── MG (slug: mg) ────────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('3','3',10),
  ('4','4',20),
  ('5','5',30),
  ('6','6',40),
  ('7','7',50),
  ('Cyberster','cyberster',60),
  ('F','f',70),
  ('HS','hs',80),
  ('Marvel R','marvel-r',90),
  ('MG TF','mg-tf',100),
  ('MG ZR','mg-zr',110),
  ('MG ZS','mg-zs',120),
  ('MG ZT','mg-zt',130),
  ('Metro','metro',140),
  ('Midget','midget',150),
  ('Montego','montego',160),
  ('Maestro','maestro',170),
  ('RV8','rv8',180),
  ('Hector','hector',190),
  ('Astor','astor',200),
  ('Gloster','gloster',210)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mg' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── MINI (slug: mini) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Mini','mini',10),
  ('Mini Clubman','mini-clubman',20),
  ('Mini Countryman','mini-countryman',30),
  ('Mini Paceman','mini-paceman',40),
  ('Mini Coupe','mini-coupe',50),
  ('Mini Roadster','mini-roadster',60),
  ('Mini Convertible','mini-convertible',70),
  ('Mini Electric (Cooper SE)','mini-electric-cooper-se',80),
  ('Mini Cooper','mini-cooper',90),
  ('Mini Cooper S','mini-cooper-s',100),
  ('Mini John Cooper Works','mini-john-cooper-works',110),
  ('Mini Aceman','mini-aceman',120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mini' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Mitsubishi (slug: mitsubishi) ────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('3000GT','3000gt',10),
  ('ASX','asx',20),
  ('Attrage','attrage',30),
  ('Carisma','carisma',40),
  ('Celeste','celeste',50),
  ('Challenger','challenger',60),
  ('Colt','colt',70),
  ('Cordia','cordia',80),
  ('Debonair','debonair',90),
  ('Delica','delica',100),
  ('Diamante','diamante',110),
  ('Eclipse','eclipse',120),
  ('Eclipse Cross','eclipse-cross',130),
  ('Endeavor','endeavor',140),
  ('FTO','fto',150),
  ('Galant','galant',160),
  ('Grandis','grandis',170),
  ('GTO','gto',180),
  ('i-MiEV','i-miev',190),
  ('L200','l200',200),
  ('L300','l300',210),
  ('L400','l400',220),
  ('Lancer','lancer',230),
  ('Lancer Evolution','lancer-evolution',240),
  ('Mirage','mirage',250),
  ('Montero','montero',260),
  ('Montero Sport','montero-sport',270),
  ('Outlander','outlander',280),
  ('Outlander Sport','outlander-sport',290),
  ('Pajero','pajero',300),
  ('Pajero Mini','pajero-mini',310),
  ('Pajero Pinin','pajero-pinin',320),
  ('Pajero Sport','pajero-sport',330),
  ('Raider','raider',340),
  ('RVR','rvr',350),
  ('Shogun','shogun',360),
  ('Sigma','sigma',370),
  ('Space Gear','space-gear',380),
  ('Space Runner','space-runner',390),
  ('Space Star','space-star',400),
  ('Starion','starion',410),
  ('Tredia','tredia',420),
  ('Triton','triton',430),
  ('Xpander','xpander',440),
  ('Xpander Cross','xpander-cross',450)
) AS v(name, slug, sort_order)
WHERE m.slug = 'mitsubishi' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Morgan (slug: morgan) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('3 Wheeler','3-wheeler',10),
  ('4/4','4-4',20),
  ('4/4 Sport','4-4-sport',30),
  ('Plus 4','plus-4',40),
  ('Plus 8','plus-8',50),
  ('Plus Six','plus-six',60),
  ('Roadster','roadster',70),
  ('Aero 8','aero-8',80),
  ('Aero Supersports','aero-supersports',90),
  ('Aero Coupe','aero-coupe',100),
  ('AeroMax','aeromax',110),
  ('EV3','ev3',120),
  ('Super 3','super-3',130),
  ('Plus Four','plus-four',140),
  ('Midsummer','midsummer',150)
) AS v(name, slug, sort_order)
WHERE m.slug = 'morgan' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Moskvitch (slug: moskvitch) ──────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('400','400',10),
  ('401','401',20),
  ('402','402',30),
  ('403','403',40),
  ('407','407',50),
  ('408','408',60),
  ('412','412',70),
  ('2137','2137',80),
  ('2138','2138',90),
  ('2140','2140',100),
  ('2141','2141',110),
  ('2142','2142',120),
  ('Aleko','aleko',130),
  ('Moskvitch 3','moskvitch-3',140),
  ('Moskvitch 3e','moskvitch-3e',150)
) AS v(name, slug, sort_order)
WHERE m.slug = 'moskvitch' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── NIO (slug: nio) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('EP9','ep9',10),
  ('ES6','es6',20),
  ('ES7','es7',30),
  ('ES8','es8',40),
  ('EC6','ec6',50),
  ('EC7','ec7',60),
  ('ET5','et5',70),
  ('ET5 Touring','et5-touring',80),
  ('ET7','et7',90),
  ('EL6','el6',100),
  ('EL7','el7',110),
  ('EL8','el8',120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'nio' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Nissan (slug: nissan) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('100NX','100nx',10),
  ('180SX','180sx',20),
  ('200SX','200sx',30),
  ('240SX','240sx',40),
  ('280ZX','280zx',50),
  ('300ZX','300zx',60),
  ('350Z','350z',70),
  ('370Z','370z',80),
  ('Almera','almera',90),
  ('Almera Tino','almera-tino',100),
  ('Altima','altima',110),
  ('Ariya','ariya',120),
  ('Armada','armada',130),
  ('Bluebird','bluebird',140),
  ('Cedric','cedric',150),
  ('Cefiro','cefiro',160),
  ('Cherry','cherry',170),
  ('Cima','cima',180),
  ('Cube','cube',190),
  ('Datsun 120Y','datsun-120y',200),
  ('Datsun 240Z','datsun-240z',210),
  ('Elgrand','elgrand',220),
  ('Figaro','figaro',230),
  ('Frontier','frontier',240),
  ('GT-R','gt-r',250),
  ('Juke','juke',260),
  ('Kicks','kicks',270),
  ('King Cab','king-cab',280),
  ('Leaf','leaf',290),
  ('Laurel','laurel',300),
  ('Maxima','maxima',310),
  ('Micra','micra',320),
  ('Murano','murano',330),
  ('Navara','navara',340),
  ('Note','note',350),
  ('NV200','nv200',360),
  ('NV300','nv300',370),
  ('NV400','nv400',380),
  ('Pathfinder','pathfinder',390),
  ('Patrol','patrol',400),
  ('Pixo','pixo',410),
  ('Prairie','prairie',420),
  ('Primera','primera',430),
  ('Pulsar','pulsar',440),
  ('Qashqai','qashqai',450),
  ('Quest','quest',460),
  ('Rogue','rogue',470),
  ('Sentra','sentra',480),
  ('Serena','serena',490),
  ('Silvia','silvia',500),
  ('Skyline','skyline',510),
  ('Sunny','sunny',520),
  ('Terrano','terrano',530),
  ('Titan','titan',540),
  ('Versa','versa',550),
  ('X-Trail','x-trail',560),
  ('Z','z',570)
) AS v(name, slug, sort_order)
WHERE m.slug = 'nissan' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── NSU (slug: nsu) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Prinz','prinz',10),
  ('Prinz 1000','prinz-1000',20),
  ('Prinz 4','prinz-4',30),
  ('Prinz Sport','prinz-sport',40),
  ('TT','tt',50),
  ('TT S','tt-s',60),
  ('Ro 80','ro-80',70),
  ('Spider','spider',80),
  ('Sport Prinz','sport-prinz',90),
  ('Quickly','quickly',100),
  ('Lambretta NSU','lambretta-nsu',110),
  ('Fox','fox',120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'nsu' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Oldsmobile (slug: oldsmobile) ────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('88','88',10),
  ('98','98',20),
  ('Achieva','achieva',30),
  ('Alero','alero',40),
  ('Aurora','aurora',50),
  ('Bravada','bravada',60),
  ('Calais','calais',70),
  ('Ciera','ciera',80),
  ('Custom Cruiser','custom-cruiser',90),
  ('Cutlass','cutlass',100),
  ('Cutlass Calais','cutlass-calais',110),
  ('Cutlass Ciera','cutlass-ciera',120),
  ('Cutlass Supreme','cutlass-supreme',130),
  ('Delta 88','delta-88',140),
  ('Dynamic 88','dynamic-88',150),
  ('F-85','f-85',160),
  ('Firenza','firenza',170),
  ('Intrigue','intrigue',180),
  ('Jetfire','jetfire',190),
  ('Omega','omega',200),
  ('Silhouette','silhouette',210),
  ('Starfire','starfire',220),
  ('Toronado','toronado',230),
  ('Vista Cruiser','vista-cruiser',240),
  ('442','442',250)
) AS v(name, slug, sort_order)
WHERE m.slug = 'oldsmobile' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Opel (slug: opel) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Adam','adam',10),
  ('Agila','agila',20),
  ('Ampera','ampera',30),
  ('Antara','antara',40),
  ('Ascona','ascona',50),
  ('Astra','astra',60),
  ('Calibra','calibra',70),
  ('Campo','campo',80),
  ('Cascada','cascada',90),
  ('Combo','combo',100),
  ('Commodore','commodore',110),
  ('Corsa','corsa',120),
  ('Crossland','crossland',130),
  ('Diplomat','diplomat',140),
  ('Frontera','frontera',150),
  ('Grandland','grandland',160),
  ('GT','gt',170),
  ('Insignia','insignia',180),
  ('Kadett','kadett',190),
  ('Karl','karl',200),
  ('Manta','manta',210),
  ('Meriva','meriva',220),
  ('Mokka','mokka',230),
  ('Monterey','monterey',240),
  ('Monza','monza',250),
  ('Movano','movano',260),
  ('Omega','omega',270),
  ('Rekord','rekord',280),
  ('Senator','senator',290),
  ('Signum','signum',300),
  ('Sintra','sintra',310),
  ('Speedster','speedster',320),
  ('Tigra','tigra',330),
  ('Vectra','vectra',340),
  ('Vivaro','vivaro',350),
  ('Zafira','zafira',360)
) AS v(name, slug, sort_order)
WHERE m.slug = 'opel' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Peugeot (slug: peugeot) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('104','104',10),
  ('106','106',20),
  ('107','107',30),
  ('108','108',40),
  ('205','205',50),
  ('206','206',60),
  ('207','207',70),
  ('208','208',80),
  ('301','301',90),
  ('304','304',100),
  ('305','305',110),
  ('306','306',120),
  ('307','307',130),
  ('308','308',140),
  ('309','309',150),
  ('404','404',160),
  ('405','405',170),
  ('406','406',180),
  ('407','407',190),
  ('408','408',200),
  ('504','504',210),
  ('505','505',220),
  ('508','508',230),
  ('604','604',240),
  ('605','605',250),
  ('607','607',260),
  ('1007','1007',270),
  ('2008','2008',280),
  ('3008','3008',290),
  ('4007','4007',300),
  ('4008','4008',310),
  ('5008','5008',320),
  ('Bipper','bipper',330),
  ('Boxer','boxer',340),
  ('Expert','expert',350),
  ('Partner','partner',360),
  ('RCZ','rcz',370),
  ('e-208','e-208',380),
  ('e-2008','e-2008',390),
  ('e-308','e-308',400),
  ('e-408','e-408',410),
  ('Landtrek','landtrek',420)
) AS v(name, slug, sort_order)
WHERE m.slug = 'peugeot' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Piaggio (slug: piaggio) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Ape','ape',10),
  ('Ape 50','ape-50',20),
  ('Ape TM','ape-tm',30),
  ('Ape Calessino','ape-calessino',40),
  ('Porter','porter',50),
  ('Porter NP6','porter-np6',60),
  ('Porter Electric','porter-electric',70),
  ('Quargo','quargo',80),
  ('MP3','mp3',90),
  ('Piaggio 1','piaggio-1',100),
  ('Piaggio Liberty','piaggio-liberty',110),
  ('Piaggio Beverly','piaggio-beverly',120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'piaggio' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Plymouth (slug: plymouth) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Acclaim','acclaim',10),
  ('Arrow','arrow',20),
  ('Barracuda','barracuda',30),
  ('Belvedere','belvedere',40),
  ('Breeze','breeze',50),
  ('Cambridge','cambridge',60),
  ('Caravelle','caravelle',70),
  ('Colt','colt',80),
  ('Concord','concord',90),
  ('Cricket','cricket',100),
  ('Duster','duster',110),
  ('Fury','fury',120),
  ('Gran Fury','gran-fury',130),
  ('GTX','gtx',140),
  ('Horizon','horizon',150),
  ('Laser','laser',160),
  ('Neon','neon',170),
  ('Prowler','prowler',180),
  ('Reliant','reliant',190),
  ('Road Runner','road-runner',200),
  ('Satellite','satellite',210),
  ('Savoy','savoy',220),
  ('Scamp','scamp',230),
  ('Sundance','sundance',240),
  ('Superbird','superbird',250),
  ('Valiant','valiant',260),
  ('Volare','volare',270),
  ('Voyager','voyager',280)
) AS v(name, slug, sort_order)
WHERE m.slug = 'plymouth' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Polestar (slug: polestar) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Polestar 1','polestar-1',10),
  ('Polestar 2','polestar-2',20),
  ('Polestar 3','polestar-3',30),
  ('Polestar 4','polestar-4',40),
  ('Polestar 5','polestar-5',50),
  ('Polestar 6','polestar-6',60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'polestar' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Pontiac (slug: pontiac) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('1000','1000',10),
  ('2000','2000',20),
  ('6000','6000',30),
  ('Acadian','acadian',40),
  ('Aztek','aztek',50),
  ('Bonneville','bonneville',60),
  ('Catalina','catalina',70),
  ('Chieftain','chieftain',80),
  ('Fiero','fiero',90),
  ('Firebird','firebird',100),
  ('G3','g3',110),
  ('G5','g5',120),
  ('G6','g6',130),
  ('G8','g8',140),
  ('Grand Am','grand-am',150),
  ('Grand Prix','grand-prix',160),
  ('GTO','gto',170),
  ('LeMans','lemans',180),
  ('Montana','montana',190),
  ('Parisienne','parisienne',200),
  ('Phoenix','phoenix',210),
  ('Safari','safari',220),
  ('Solstice','solstice',230),
  ('Star Chief','star-chief',240),
  ('Sunbird','sunbird',250),
  ('Sunfire','sunfire',260),
  ('Tempest','tempest',270),
  ('Torrent','torrent',280),
  ('Trans Am','trans-am',290),
  ('Ventura','ventura',300),
  ('Vibe','vibe',310),
  ('Wave','wave',320)
) AS v(name, slug, sort_order)
WHERE m.slug = 'pontiac' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Porsche (slug: porsche) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('356','356',10),
  ('550 Spyder','550-spyder',20),
  ('718','718',30),
  ('904','904',40),
  ('906','906',50),
  ('908','908',60),
  ('910','910',70),
  ('914','914',80),
  ('918 Spyder','918-spyder',90),
  ('924','924',100),
  ('928','928',110),
  ('930','930',120),
  ('944','944',130),
  ('959','959',140),
  ('968','968',150),
  ('911','911',160),
  ('Boxster','boxster',170),
  ('Cayman','cayman',180),
  ('Carrera GT','carrera-gt',190),
  ('Macan','macan',200),
  ('Cayenne','cayenne',210),
  ('Panamera','panamera',220),
  ('Taycan','taycan',230),
  ('912','912',240),
  ('914/6','914-6',250)
) AS v(name, slug, sort_order)
WHERE m.slug = 'porsche' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Proton (slug: proton) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Arena','arena',10),
  ('Ertiga','ertiga',20),
  ('Exora','exora',30),
  ('Gen-2','gen-2',40),
  ('Inspira','inspira',50),
  ('Iriz','iriz',60),
  ('Juara','juara',70),
  ('Persona','persona',80),
  ('Preve','preve',90),
  ('Putra','putra',100),
  ('Saga','saga',110),
  ('Satria','satria',120),
  ('Satria Neo','satria-neo',130),
  ('Savvy','savvy',140),
  ('Suprima S','suprima-s',150),
  ('Tiara','tiara',160),
  ('Waja','waja',170),
  ('Wira','wira',180),
  ('X50','x50',190),
  ('X70','x70',200),
  ('X90','x90',210)
) AS v(name, slug, sort_order)
WHERE m.slug = 'proton' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Renault (slug: renault) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('4','4',10),
  ('5','5',20),
  ('6','6',30),
  ('7','7',40),
  ('8','8',50),
  ('9','9',60),
  ('10','10',70),
  ('11','11',80),
  ('12','12',90),
  ('14','14',100),
  ('15','15',110),
  ('16','16',120),
  ('17','17',130),
  ('18','18',140),
  ('19','19',150),
  ('20','20',160),
  ('21','21',170),
  ('25','25',180),
  ('30','30',190),
  ('Alaskan','alaskan',200),
  ('Arkana','arkana',210),
  ('Austral','austral',220),
  ('Avantime','avantime',230),
  ('Captur','captur',240),
  ('Clio','clio',250),
  ('Espace','espace',260),
  ('Fluence','fluence',270),
  ('Fuego','fuego',280),
  ('Kadjar','kadjar',290),
  ('Kangoo','kangoo',300),
  ('Koleos','koleos',310),
  ('Laguna','laguna',320),
  ('Latitude','latitude',330),
  ('Master','master',340),
  ('Megane','megane',350),
  ('Modus','modus',360),
  ('Rafale','rafale',370),
  ('Safrane','safrane',380),
  ('Scenic','scenic',390),
  ('Symbol','symbol',400),
  ('Talisman','talisman',410),
  ('Trafic','trafic',420),
  ('Twingo','twingo',430),
  ('Vel Satis','vel-satis',440),
  ('Wind','wind',450),
  ('Zoe','zoe',460)
) AS v(name, slug, sort_order)
WHERE m.slug = 'renault' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Rolls-Royce (slug: rolls-royce) ──────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('10 hp','10-hp',10),
  ('20 hp','20-hp',20),
  ('20/25','20-25',30),
  ('25/30','25-30',40),
  ('Silver Ghost','silver-ghost',50),
  ('Silver Wraith','silver-wraith',60),
  ('Silver Cloud','silver-cloud',70),
  ('Silver Shadow','silver-shadow',80),
  ('Silver Spirit','silver-spirit',90),
  ('Silver Spur','silver-spur',100),
  ('Silver Seraph','silver-seraph',110),
  ('Phantom','phantom',120),
  ('Phantom I','phantom-i',130),
  ('Phantom II','phantom-ii',140),
  ('Phantom III','phantom-iii',150),
  ('Phantom IV','phantom-iv',160),
  ('Phantom V','phantom-v',170),
  ('Phantom VI','phantom-vi',180),
  ('Phantom VII','phantom-vii',190),
  ('Phantom VIII','phantom-viii',200),
  ('Corniche','corniche',210),
  ('Camargue','camargue',220),
  ('Park Ward','park-ward',230),
  ('Ghost','ghost',240),
  ('Wraith','wraith',250),
  ('Dawn','dawn',260),
  ('Cullinan','cullinan',270),
  ('Spectre','spectre',280)
) AS v(name, slug, sort_order)
WHERE m.slug = 'rolls-royce' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Rover (slug: rover) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('10','10',10),
  ('12','12',20),
  ('14','14',30),
  ('16','16',40),
  ('20','20',50),
  ('25','25',60),
  ('45','45',70),
  ('75','75',80),
  ('100','100',90),
  ('200','200',100),
  ('213','213',110),
  ('214','214',120),
  ('216','216',130),
  ('218','218',140),
  ('220','220',150),
  ('400','400',160),
  ('414','414',170),
  ('416','416',180),
  ('418','418',190),
  ('420','420',200),
  ('600','600',210),
  ('620','620',220),
  ('623','623',230),
  ('800','800',240),
  ('820','820',250),
  ('825','825',260),
  ('827','827',270),
  ('CityRover','cityrover',280),
  ('Maestro','maestro',290),
  ('Montego','montego',300),
  ('Mini','mini',310),
  ('P4','p4',320),
  ('P5','p5',330),
  ('P6','p6',340),
  ('SD1','sd1',350),
  ('Streetwise','streetwise',360),
  ('Metro','metro',370),
  ('Tourer','tourer',380)
) AS v(name, slug, sort_order)
WHERE m.slug = 'rover' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Saab (slug: saab) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('92','92',10),
  ('93','93',20),
  ('95','95',30),
  ('96','96',40),
  ('99','99',50),
  ('900','900',60),
  ('9000','9000',70),
  ('9-2X','9-2x',80),
  ('9-3','9-3',90),
  ('9-4X','9-4x',100),
  ('9-5','9-5',110),
  ('9-7X','9-7x',120),
  ('Sonett','sonett',130),
  ('Sonett II','sonett-ii',140),
  ('Sonett III','sonett-iii',150),
  ('Saab 90','saab-90',160),
  ('Saab 600','saab-600',170)
) AS v(name, slug, sort_order)
WHERE m.slug = 'saab' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Samand (slug: samand) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Samand','samand',10),
  ('Samand LX','samand-lx',20),
  ('Samand EL','samand-el',30),
  ('Samand SE','samand-se',40),
  ('Samand Soren','samand-soren',50),
  ('Samand Soren ELX','samand-soren-elx',60),
  ('Samand Soren Plus','samand-soren-plus',70),
  ('Samand Sarir','samand-sarir',80),
  ('Samand Runna','samand-runna',90),
  ('Samand Dena','samand-dena',100),
  ('Samand Dena Plus','samand-dena-plus',110)
) AS v(name, slug, sort_order)
WHERE m.slug = 'samand' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Santana (slug: santana) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('PS-10','ps-10',10),
  ('PS-20','ps-20',20),
  ('Santana 300','santana-300',30),
  ('Santana 350','santana-350',40),
  ('Anibal','anibal',50),
  ('Samarai','samarai',60),
  ('Santana S2000','santana-s2000',70),
  ('Santana 2000','santana-2000',80),
  ('Santana Ligero','santana-ligero',90),
  ('Santana Motor 88','santana-motor-88',100),
  ('Santana Motor 109','santana-motor-109',110)
) AS v(name, slug, sort_order)
WHERE m.slug = 'santana' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── SEAT (slug: seat) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('600','600',10),
  ('850','850',20),
  ('1200','1200',30),
  ('124','124',40),
  ('127','127',50),
  ('128','128',60),
  ('131','131',70),
  ('132','132',80),
  ('133','133',90),
  ('Arosa','arosa',100),
  ('Alhambra','alhambra',110),
  ('Altea','altea',120),
  ('Altea XL','altea-xl',130),
  ('Altea Freetrack','altea-freetrack',140),
  ('Cordoba','cordoba',150),
  ('Exeo','exeo',160),
  ('Fura','fura',170),
  ('Ibiza','ibiza',180),
  ('Inca','inca',190),
  ('Leon','leon',200),
  ('Malaga','malaga',210),
  ('Marbella','marbella',220),
  ('Mii','mii',230),
  ('Ronda','ronda',240),
  ('Tarraco','tarraco',250),
  ('Terra','terra',260),
  ('Toledo','toledo',270),
  ('Ateca','ateca',280),
  ('Arona','arona',290),
  ('Leon Cupra','leon-cupra',300)
) AS v(name, slug, sort_order)
WHERE m.slug = 'seat' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Skoda (slug: skoda) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('100','100',10),
  ('105','105',20),
  ('110','110',30),
  ('120','120',40),
  ('130','130',50),
  ('135','135',60),
  ('136','136',70),
  ('Citigo','citigo',80),
  ('Fabia','fabia',90),
  ('Felicia','felicia',100),
  ('Favorit','favorit',110),
  ('Forman','forman',120),
  ('Kamiq','kamiq',130),
  ('Karoq','karoq',140),
  ('Kodiaq','kodiaq',150),
  ('Octavia','octavia',160),
  ('Rapid','rapid',170),
  ('Roomster','roomster',180),
  ('Scala','scala',190),
  ('Superb','superb',200),
  ('Yeti','yeti',210),
  ('Enyaq','enyaq',220),
  ('Slavia','slavia',230),
  ('Kushaq','kushaq',240)
) AS v(name, slug, sort_order)
WHERE m.slug = 'skoda' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Smart (slug: smart) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('City-Coupe','city-coupe',10),
  ('Crossblade','crossblade',20),
  ('ForTwo','fortwo',30),
  ('ForTwo Cabrio','fortwo-cabrio',40),
  ('ForFour','forfour',50),
  ('Roadster','roadster',60),
  ('Roadster Coupe','roadster-coupe',70),
  ('Smart #1','smart-1',80),
  ('Smart #3','smart-3',90),
  ('Smart #5','smart-5',100)
) AS v(name, slug, sort_order)
WHERE m.slug = 'smart' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Spyker (slug: spyker) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('C8 Spyder','c8-spyder',10),
  ('C8 Laviolette','c8-laviolette',20),
  ('C8 Double 12 S','c8-double-12-s',30),
  ('C8 Aileron','c8-aileron',40),
  ('C8 Preliator','c8-preliator',50),
  ('D12 Peking-to-Paris','d12-peking-to-paris',60),
  ('B6 Venator','b6-venator',70),
  ('B6 Venator Spyder','b6-venator-spyder',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'spyker' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── SsangYong (slug: ssangyong-kgm) ──────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Actyon','actyon',10),
  ('Actyon Sports','actyon-sports',20),
  ('Chairman','chairman',30),
  ('Chairman H','chairman-h',40),
  ('Chairman W','chairman-w',50),
  ('Korando','korando',60),
  ('Korando Turismo','korando-turismo',70),
  ('Kyron','kyron',80),
  ('Musso','musso',90),
  ('Musso Sports','musso-sports',100),
  ('Rexton','rexton',110),
  ('Rexton Sports','rexton-sports',120),
  ('Rodius','rodius',130),
  ('Stavic','stavic',140),
  ('Tivoli','tivoli',150),
  ('Tivoli XLV','tivoli-xlv',160),
  ('Torres','torres',170),
  ('XLV','xlv',180),
  ('Korando e-Motion','korando-e-motion',190)
) AS v(name, slug, sort_order)
WHERE m.slug = 'ssangyong-kgm' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Subaru (slug: subaru) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('360','360',10),
  ('1000','1000',20),
  ('Alcyone','alcyone',30),
  ('Ascent','ascent',40),
  ('Baja','baja',50),
  ('BRAT','brat',60),
  ('BRZ','brz',70),
  ('Crosstrek','crosstrek',80),
  ('Dex','dex',90),
  ('Domingo','domingo',100),
  ('Exiga','exiga',110),
  ('Forester','forester',120),
  ('Impreza','impreza',130),
  ('Justy','justy',140),
  ('Legacy','legacy',150),
  ('Leone','leone',160),
  ('Levorg','levorg',170),
  ('Outback','outback',180),
  ('Pleo','pleo',190),
  ('R1','r1',200),
  ('R2','r2',210),
  ('Sambar','sambar',220),
  ('Solterra','solterra',230),
  ('Stella','stella',240),
  ('SVX','svx',250),
  ('Trezia','trezia',260),
  ('Tribeca','tribeca',270),
  ('Vivio','vivio',280),
  ('WRX','wrx',290),
  ('WRX STI','wrx-sti',300),
  ('XV','xv',310)
) AS v(name, slug, sort_order)
WHERE m.slug = 'subaru' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Suzuki (slug: suzuki) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Aerio','aerio',10),
  ('Alto','alto',20),
  ('Baleno','baleno',30),
  ('Cappuccino','cappuccino',40),
  ('Carry','carry',50),
  ('Celerio','celerio',60),
  ('Ciaz','ciaz',70),
  ('Cultus','cultus',80),
  ('Equator','equator',90),
  ('Ertiga','ertiga',100),
  ('Esteem','esteem',110),
  ('Forenza','forenza',120),
  ('Fronte','fronte',130),
  ('Grand Vitara','grand-vitara',140),
  ('Ignis','ignis',150),
  ('Jimny','jimny',160),
  ('Kizashi','kizashi',170),
  ('Liana','liana',180),
  ('Maruti 800','maruti-800',190),
  ('Reno','reno',200),
  ('Samurai','samurai',210),
  ('Sidekick','sidekick',220),
  ('SJ410','sj410',230),
  ('SJ413','sj413',240),
  ('Splash','splash',250),
  ('Swift','swift',260),
  ('SX4','sx4',270),
  ('Vitara','vitara',280),
  ('Wagon R','wagon-r',290),
  ('X-90','x-90',300),
  ('XL7','xl7',310)
) AS v(name, slug, sort_order)
WHERE m.slug = 'suzuki' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── SWM (slug: swm) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('G01','g01',10),
  ('G01F','g01f',20),
  ('G03','g03',30),
  ('G05','g05',40),
  ('G05 Pro','g05-pro',50),
  ('X3','x3',60),
  ('X7','x7',70),
  ('Tiger','tiger',80),
  ('Big Tiger','big-tiger',90),
  ('SWM EV1','swm-ev1',100),
  ('SWM E1','swm-e1',110)
) AS v(name, slug, sort_order)
WHERE m.slug = 'swm' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Talbot (slug: talbot) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('105','105',10),
  ('1100','1100',20),
  ('1307','1307',30),
  ('1308','1308',40),
  ('1309','1309',50),
  ('1510','1510',60),
  ('160','160',70),
  ('1610','1610',80),
  ('180','180',90),
  ('2-Litre','2-litre',100),
  ('Alpine','alpine',110),
  ('Avenger','avenger',120),
  ('Horizon','horizon',130),
  ('Lago','lago',140),
  ('Matra Rancho','matra-rancho',150),
  ('Murena','murena',160),
  ('Samba','samba',170),
  ('Solara','solara',180),
  ('Sunbeam','sunbeam',190),
  ('Tagora','tagora',200),
  ('Express','express',210)
) AS v(name, slug, sort_order)
WHERE m.slug = 'talbot' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Tata (slug: tata) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Altroz','altroz',10),
  ('Aria','aria',20),
  ('Bolt','bolt',30),
  ('Curvv','curvv',40),
  ('Harrier','harrier',50),
  ('Hexa','hexa',60),
  ('Indica','indica',70),
  ('Indica Vista','indica-vista',80),
  ('Indigo','indigo',90),
  ('Indigo Marina','indigo-marina',100),
  ('Indigo Manza','indigo-manza',110),
  ('Nexon','nexon',120),
  ('Punch','punch',130),
  ('Safari','safari',140),
  ('Safari Storme','safari-storme',150),
  ('Sierra','sierra',160),
  ('Sumo','sumo',170),
  ('Sumo Grande','sumo-grande',180),
  ('Tigor','tigor',190),
  ('Tiago','tiago',200),
  ('Vista','vista',210),
  ('Winger','winger',220),
  ('Xenon','xenon',230),
  ('Nano','nano',240),
  ('Magic','magic',250),
  ('Ace','ace',260),
  ('Super Ace','super-ace',270)
) AS v(name, slug, sort_order)
WHERE m.slug = 'tata' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Tesla (slug: tesla) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Roadster','roadster',10),
  ('Roadster (2025)','roadster-2025',20),
  ('Model S','model-s',30),
  ('Model 3','model-3',40),
  ('Model X','model-x',50),
  ('Model Y','model-y',60),
  ('Cybertruck','cybertruck',70),
  ('Tesla Semi','tesla-semi',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'tesla' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Togg (slug: togg) ────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('T10X','t10x',10),
  ('T10F','t10f',20)
) AS v(name, slug, sort_order)
WHERE m.slug = 'togg' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Toyota (slug: toyota) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('4Runner','4runner',10),
  ('86','86',20),
  ('Alphard','alphard',30),
  ('Aqua','aqua',40),
  ('Aristo','aristo',50),
  ('Auris','auris',60),
  ('Avalon','avalon',70),
  ('Avanza','avanza',80),
  ('Avensis','avensis',90),
  ('Aygo','aygo',100),
  ('bZ3','bz3',110),
  ('bZ4X','bz4x',120),
  ('C-HR','c-hr',130),
  ('Camry','camry',140),
  ('Carina','carina',150),
  ('Celica','celica',160),
  ('Century','century',170),
  ('Chaser','chaser',180),
  ('Corolla','corolla',190),
  ('Corolla Cross','corolla-cross',200),
  ('Corolla Verso','corolla-verso',210),
  ('Cressida','cressida',220),
  ('Crown','crown',230),
  ('Echo','echo',240),
  ('FJ Cruiser','fj-cruiser',250),
  ('Fortuner','fortuner',260),
  ('GR86','gr86',270),
  ('GR Corolla','gr-corolla',280),
  ('GR Yaris','gr-yaris',290),
  ('Harrier','harrier',300),
  ('HiAce','hiace',310),
  ('Highlander','highlander',320),
  ('Hilux','hilux',330),
  ('iQ','iq',340),
  ('Ist','ist',350),
  ('Land Cruiser','land-cruiser',360),
  ('LiteAce','liteace',370),
  ('Mark II','mark-ii',380),
  ('Matrix','matrix',390),
  ('Mirai','mirai',400),
  ('MR2','mr2',410),
  ('Noah','noah',420),
  ('Paseo','paseo',430),
  ('Picnic','picnic',440),
  ('Previa','previa',450),
  ('Prius','prius',460),
  ('Proace','proace',470),
  ('Probox','probox',480),
  ('RAV4','rav4',490),
  ('Rush','rush',500),
  ('Sequoia','sequoia',510),
  ('Sienna','sienna',520),
  ('Soarer','soarer',530),
  ('Starlet','starlet',540),
  ('Supra','supra',550),
  ('Tacoma','tacoma',560),
  ('Tercel','tercel',570),
  ('TownAce','townace',580),
  ('Tundra','tundra',590),
  ('Urban Cruiser','urban-cruiser',600),
  ('Venza','venza',610),
  ('Verso','verso',620),
  ('Yaris','yaris',630),
  ('Yaris Cross','yaris-cross',640),
  ('bZ1','bz1',650),
  ('bZ2','bz2',660),
  ('bZ3X','bz3x',670),
  ('bZ5','bz5',680)
) AS v(name, slug, sort_order)
WHERE m.slug = 'toyota' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Trabant (slug: trabant) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('P50','p50',10),
  ('P60','p60',20),
  ('P601','p601',30),
  ('P601 Universal','p601-universal',40),
  ('Tramp','tramp',50),
  ('Trabant 1.1','trabant-11',60)
) AS v(name, slug, sort_order)
WHERE m.slug = 'trabant' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Triumph (slug: triumph) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Acclaim','acclaim',10),
  ('Dolomite','dolomite',20),
  ('GT6','gt6',30),
  ('Herald','herald',40),
  ('Mayflower','mayflower',50),
  ('Renown','renown',60),
  ('Spitfire','spitfire',70),
  ('Stag','stag',80),
  ('TR2','tr2',90),
  ('TR3','tr3',100),
  ('TR3A','tr3a',110),
  ('TR4','tr4',120),
  ('TR4A','tr4a',130),
  ('TR5','tr5',140),
  ('TR6','tr6',150),
  ('TR7','tr7',160),
  ('TR8','tr8',170),
  ('Toledo','toledo',180),
  ('Vitesse','vitesse',190),
  ('1300','1300',200),
  ('1500','1500',210),
  ('2000','2000',220),
  ('2500','2500',230),
  ('Italia 2000','italia-2000',240)
) AS v(name, slug, sort_order)
WHERE m.slug = 'triumph' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── TVR (slug: tvr) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('280i','280i',10),
  ('3000M','3000m',20),
  ('350i','350i',30),
  ('390SE','390se',40),
  ('420SEAC','420seac',50),
  ('450SEAC','450seac',60),
  ('Cerbera','cerbera',70),
  ('Chimaera','chimaera',80),
  ('Grantura','grantura',90),
  ('Griffith','griffith',100),
  ('M Series','m-series',110),
  ('S Series','s-series',120),
  ('Sagaris','sagaris',130),
  ('Tamora','tamora',140),
  ('Tasmin','tasmin',150),
  ('T350','t350',160),
  ('Tuscan','tuscan',170),
  ('Typhon','typhon',180),
  ('V8S','v8s',190),
  ('Vixen','vixen',200),
  ('T440R','t440r',210),
  ('Speed 12','speed-12',220)
) AS v(name, slug, sort_order)
WHERE m.slug = 'tvr' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Volkswagen (slug: volkswagen) ────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Amarok','amarok',10),
  ('Arteon','arteon',20),
  ('Atlas','atlas',30),
  ('Beetle','beetle',40),
  ('Bora','bora',50),
  ('Caddy','caddy',60),
  ('CC','cc',70),
  ('Corrado','corrado',80),
  ('Crafter','crafter',90),
  ('Eos','eos',100),
  ('Fox','fox',110),
  ('Golf','golf',120),
  ('Golf Plus','golf-plus',130),
  ('Golf Sportsvan','golf-sportsvan',140),
  ('ID.3','id3',150),
  ('ID.4','id4',160),
  ('ID.5','id5',170),
  ('ID.6','id6',180),
  ('ID.7','id7',190),
  ('ID.Buzz','idbuzz',200),
  ('Jetta','jetta',210),
  ('Karmann Ghia','karmann-ghia',220),
  ('Lupo','lupo',230),
  ('Multivan','multivan',240),
  ('Passat','passat',250),
  ('Passat CC','passat-cc',260),
  ('Phaeton','phaeton',270),
  ('Polo','polo',280),
  ('Santana','santana',290),
  ('Scirocco','scirocco',300),
  ('Sharan','sharan',310),
  ('Taigo','taigo',320),
  ('T-Cross','t-cross',330),
  ('T-Roc','t-roc',340),
  ('Teramont','teramont',350),
  ('Tiguan','tiguan',360),
  ('Touareg','touareg',370),
  ('Touran','touran',380),
  ('Transporter','transporter',390),
  ('Up','up',400),
  ('Vento','vento',410),
  ('Type 1 (Beetle)','type-1-beetle',420),
  ('Type 2 (Transporter)','type-2-transporter',430),
  ('Type 3','type-3',440),
  ('Type 4','type-4',450)
) AS v(name, slug, sort_order)
WHERE m.slug = 'volkswagen' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Volvo (slug: volvo) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('120','120',10),
  ('140','140',20),
  ('164','164',30),
  ('240','240',40),
  ('260','260',50),
  ('340','340',60),
  ('360','360',70),
  ('440','440',80),
  ('460','460',90),
  ('480','480',100),
  ('740','740',110),
  ('760','760',120),
  ('780','780',130),
  ('850','850',140),
  ('940','940',150),
  ('960','960',160),
  ('C30','c30',170),
  ('C40','c40',180),
  ('C70','c70',190),
  ('S40','s40',200),
  ('S60','s60',210),
  ('S70','s70',220),
  ('S80','s80',230),
  ('S90','s90',240),
  ('V40','v40',250),
  ('V50','v50',260),
  ('V60','v60',270),
  ('V70','v70',280),
  ('V90','v90',290),
  ('XC40','xc40',300),
  ('XC60','xc60',310),
  ('XC70','xc70',320),
  ('XC90','xc90',330),
  ('EX30','ex30',340),
  ('EX40','ex40',350),
  ('EX90','ex90',360),
  ('Polestar 1','polestar-1',370),
  ('Polestar 2','polestar-2',380)
) AS v(name, slug, sort_order)
WHERE m.slug = 'volvo' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Voyah (slug: voyah) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('Free','free',10),
  ('Dreamer','dreamer',20),
  ('Passion','passion',30),
  ('Zhiyin','zhiyin',40)
) AS v(name, slug, sort_order)
WHERE m.slug = 'voyah' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Wartburg (slug: wartburg) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('311','311',10),
  ('312','312',20),
  ('313','313',30),
  ('353','353',40),
  ('353W','353w',50),
  ('1.3','13',60),
  ('Wartburg Sport','wartburg-sport',70),
  ('Wartburg Tourist','wartburg-tourist',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'wartburg' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── WEY (slug: wey) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('VV5','vv5',10),
  ('VV6','vv6',20),
  ('VV7','vv7',30),
  ('P8','p8',40),
  ('Mocha','mocha',50),
  ('Macchiato','macchiato',60),
  ('Latte','latte',70),
  ('Coffee 01','coffee-01',80),
  ('Coffee 02','coffee-02',90),
  ('Coffee 03','coffee-03',100),
  ('Gaoshan','gaoshan',110),
  ('Lanshan','lanshan',120)
) AS v(name, slug, sort_order)
WHERE m.slug = 'wey' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Wiesmann (slug: wiesmann) ────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('MF3','mf3',10),
  ('MF4','mf4',20),
  ('MF4-S','mf4-s',30),
  ('MF5','mf5',40),
  ('MF5 GT','mf5-gt',50),
  ('MF5 Roadster','mf5-roadster',60),
  ('GT MF4','gt-mf4',70),
  ('GT MF5','gt-mf5',80),
  ('Project Thunderball','project-thunderball',90)
) AS v(name, slug, sort_order)
WHERE m.slug = 'wiesmann' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── XEV (slug: xev) ──────────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('YOYO','yoyo',10),
  ('Kitty','kitty',20),
  ('Porter EV','porter-ev',30)
) AS v(name, slug, sort_order)
WHERE m.slug = 'xev' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Xiaomi (slug: xiaomi) ────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('SU7','su7',10),
  ('SU7 Pro','su7-pro',20),
  ('SU7 Max','su7-max',30),
  ('YU7','yu7',40)
) AS v(name, slug, sort_order)
WHERE m.slug = 'xiaomi' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── XPeng (slug: xpeng) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('G3','g3',10),
  ('G3i','g3i',20),
  ('G6','g6',30),
  ('G9','g9',40),
  ('P5','p5',50),
  ('P7','p7',60),
  ('P7i','p7i',70),
  ('X9','x9',80)
) AS v(name, slug, sort_order)
WHERE m.slug = 'xpeng' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Zastava (slug: zastava) ──────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('10','10',10),
  ('101','101',20),
  ('102','102',30),
  ('103','103',40),
  ('750','750',50),
  ('850','850',60),
  ('Yugo','yugo',70),
  ('Yugo 45','yugo-45',80),
  ('Yugo 55','yugo-55',90),
  ('Yugo 60','yugo-60',100),
  ('Yugo 65','yugo-65',110),
  ('Yugo 70','yugo-70',120),
  ('Yugo 75','yugo-75',130),
  ('Yugo 80','yugo-80',140),
  ('Yugo 90','yugo-90',150),
  ('Yugo Cabrio','yugo-cabrio',160),
  ('Florida','florida',170),
  ('Skala','skala',180),
  ('Poly','poly',190),
  ('AR 55','ar-55',200),
  ('Campagnola','campagnola',210),
  ('Zastava 128','zastava-128',220)
) AS v(name, slug, sort_order)
WHERE m.slug = 'zastava' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;
-- ── Zeekr (slug: zeekr) ──────────────────────────────────────────────────
INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)
SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'
FROM car_makes m
CROSS JOIN (VALUES
  ('001','001',10),
  ('007','007',20),
  ('009','009',30),
  ('X','x',40),
  ('MIX','mix',50)
) AS v(name, slug, sort_order)
WHERE m.slug = 'zeekr' AND m.is_visible = true
ON CONFLICT (make_id, name) DO NOTHING;

COMMIT;
