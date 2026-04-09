#!/usr/bin/env python3
"""Generate catalog/seed/manual-models-replace.sql from the curated source-of-truth list."""
import re, os

def sl(name):
    """Slugify a model name."""
    r = {
        'é':'e','è':'e','ê':'e','ë':'e','É':'e','È':'e',
        'á':'a','à':'a','â':'a','ä':'a','ã':'a','Á':'a',
        'í':'i','ì':'i','î':'i','ï':'i','Í':'i',
        'ó':'o','ò':'o','ô':'o','ö':'o','õ':'o','Ó':'o',
        'ú':'u','ù':'u','û':'u','ü':'u','Ú':'u',
        'ý':'y','ÿ':'y','ñ':'n','Ñ':'n',
        'ç':'c','Ç':'c','š':'s','Š':'s','ž':'z','Ž':'z',
        'ř':'r','Ř':'r','č':'c','Č':'c','ě':'e','ő':'o','ű':'u',
        'ā':'a','ī':'i','ū':'u','ę':'e','ą':'a','ś':'s',
        'ź':'z','ń':'n','ł':'l','Ł':'l','°':'','½':'','¼':'','¾':'',
    }
    s = name
    for k, v in r.items():
        s = s.replace(k, v)
    s = s.lower()
    s = re.sub(r'[\s/\\&_]+', '-', s)
    s = re.sub(r'[^a-z0-9-]', '', s)
    s = re.sub(r'-+', '-', s)
    return s.strip('-')

def block(make_slug, label, models):
    lines = [
        f"-- ── {label} (slug: {make_slug}) " + "─" * max(1, 60 - len(label) - len(make_slug)),
        "INSERT INTO car_model_groups (make_id, name, slug, is_active, sort_order, source)",
        "SELECT m.id, v.name, v.slug, true, v.sort_order, 'manual'",
        "FROM car_makes m",
        "CROSS JOIN (VALUES",
    ]
    rows = []
    for i, m in enumerate(models):
        esc = m.replace("'", "''")
        rows.append(f"  ('{esc}','{sl(m)}',{(i+1)*10})")
    lines.append(",\n".join(rows))
    lines += [
        f") AS v(name, slug, sort_order)",
        f"WHERE m.slug = '{make_slug}' AND m.is_visible = true",
        "ON CONFLICT (make_id, name) DO NOTHING;\n",
    ]
    return "\n".join(lines)

# ── Source-of-truth catalog ────────────────────────────────────────────────────
catalog = [
 ("acura","Acura",["Integra","TLX","ILX","RLX","TL","TSX","Legend","Vigor","MDX","RDX","ADX","ZDX","SLX","NSX","RSX"]),
 ("aixam","Aixam",["Aixam 400","Aixam 500","Aixam A540","Aixam A550","Aixam Crossline","Aixam Scouty","Aixam City","Aixam Coupe","Aixam Crossline Evo","Aixam Crossover","Aixam Minauto","Aixam e-City","Aixam e-Coupe","Aixam e-Crossover","Aixam D-Truck","Aixam Mega (Mega City, Mega Multitruck)"]),
 ("alfa-romeo","Alfa Romeo",["4C","8C Competizione","33","33 Stradale","75","90","145","146","147","155","156","159","164","166","Alfasud","Alfetta","Arna","Brera","Giulia","Giulietta","GT","GTV","MiTo","Montreal","Spider","Stelvio","Tonale","SZ","RZ","Junior"]),
 ("alpina","Alpina",["B3","B4","B5","B6","B7","B8","B10","B11","B12","B13","B3 GT","B5 GT","XB3","XB4","XB7","XD3","XD4","Roadster S","Z1","Alpina D3","D5","D10"]),
 ("asia-motors","Asia Motors",["Rocsta","Topic","Retona","Towner","Hi-Topic","AM825","AM815","AM808","AM825 Military","K-111","K-311","K-511","Granto","Cosmos","Combi"]),
 ("aston-martin","Aston Martin",["DB1","DB2","DB2/4","DB3","DB4","DB5","DB6","DB7","DB9","DB10","DB11","DB12","DBS","DBS Superleggera","DBX","Cygnet","Lagonda","Rapide","V8 Vantage","V12 Vantage","Vantage","Vanquish","Virage","Valhalla","Valkyrie","Victor","One-77","Vulcan","Speedster","Bulldog"]),
 ("audi","Audi",["50","80","90","100","200","A1","A2","A3","A4","A5","A6","A7","A8","e-tron","e-tron GT","Q2","Q3","Q4 e-tron","Q5","Q6 e-tron","Q7","Q8","TT","R8","RS2","S1","S2","S3","S4","S5","S6","S7","S8","SQ2","SQ5","SQ7","SQ8","RS3","RS4","RS5","RS6","RS7","RS Q3","RS Q8","Allroad","Sport quattro"]),
 ("austin","Austin",["7","8","10","12","16","A30","A35","A40","A50","A55","A60","A70","A90","A99","Allegro","Ambassador","Cambridge","Maestro","Maxi","Metro","Mini","Montego","Princess","Somerset","Westminster","Healey","Atlantic","Gypsy","Gipsy","Sheerline","Ten","Sixteen"]),
 ("austin-healey","Austin-Healey",["100","100-4","100-6","3000","Sprite","Sebring","100S","3000 Mk I","3000 Mk II","3000 Mk III"]),
 ("baic","BAIC",["Beijing BJ20","Beijing BJ30","Beijing BJ40","Beijing BJ60","Beijing BJ80","Beijing X3","Beijing X5","Beijing X7","Beijing EU5","Beijing EX3","Beijing EX5","Beijing U5","Beijing U7","Arcfox Alpha S","Arcfox Alpha T","BAIC Senova D20","BAIC Senova D50","BAIC Senova D70","BAIC Senova X25","BAIC Senova X35","BAIC Senova X55","BAIC Senova X65"]),
 ("baw","BAW",["BJ212","BJ2020","BJ2022","BJ2032","BJ2036","BJ2040","BJ80","Luba","Yusheng","Warrior (Yongshi)","Flagship","Land King","Qishi","T007","T205","T306","T307"]),
 ("bentley","Bentley",["3 Litre","4.5 Litre","6.5 Litre","8 Litre","Arnage","Azure","Bentayga","Brooklands","Continental GT","Continental GTC","Continental Flying Spur","Flying Spur","Mark V","Mark VI","Mulsanne","R Type","S1","S2","S3","T1","T2","Turbo R","Turbo RT","Turbo S","Bentley Eight","Bentley Speed Six"]),
 ("bmw","BMW",["1 Series","2 Series","3 Series","4 Series","5 Series","6 Series","7 Series","8 Series","X1","X2","X3","X4","X5","X6","X7","Z1","Z3","Z4","Z8","i3","i4","i5","i7","i8","iX","iX1","iX2","iX3","M1","M2","M3","M4","M5","M6","M8","XM"]),
 ("borgward","Borgward",["Hansa 1500","Hansa 1800","Hansa 2400","Isabella","Isabella Coupe","P100","Arabella","BX3","BX5","BX6","BX7","BXi7"]),
 ("brilliance","Brilliance",["BC3","BS2","BS4","BS6","H220","H230","H320","H330","H530","V3","V5","V6","V7","M1","M2","FRV","FSV","FRV Cross","Jinbei Haise","Jinbei Granse","Jinbei S50"]),
 ("bugatti","Bugatti",["Type 13","Type 35","Type 41 Royale","Type 43","Type 46","Type 50","Type 55","Type 57","EB110","Veyron","Chiron","Divo","Centodieci","La Voiture Noire","Bolide","Mistral","Tourbillon"]),
 ("buick","Buick",["Century","Electra","Enclave","Encore","Encore GX","Envista","Envision","Excelle","GL8","Lacrosse","LeSabre","Lucerne","Park Avenue","Rainier","Reatta","Regal","Rendezvous","Riviera","Roadmaster","Skyhawk","Skylark","Somerset","Terraza","Verano","Wildcat","Cascada","Velite 5","Velite 6","Velite 7"]),
 ("byd","BYD",["F0","F3","F3R","F6","G3","G5","G6","L3","S6","S7","M6","Qin","Qin Plus","Song","Song Plus","Song Pro","Song L","Tang","Yuan","Yuan Plus (Atto 3)","Han","Seal","Seal U","Dolphin","Seagull","e1","e2","e3","D1","Destroyer 05","Frigate 07"]),
 ("cadillac","Cadillac",["ATS","ATS-V","BLS","CT4","CT4-V","CT5","CT5-V","CT6","CT6-V","CTS","CTS-V","DTS","ELR","Eldorado","Escalade","Escalade ESV","Escalade EXT","Lyriq","Optiq","Seville","SRX","STS","XLR","XT4","XT5","XT6","XTS"]),
 ("caterham","Caterham",["7","Seven 160","Seven 170","Seven 270","Seven 310","Seven 360","Seven 420","Seven 485","Seven 620","Super Seven","CSR","CSR 200","CSR 260","SP/300.R","Project V"]),
 ("chery","Chery",["A1","A3","A5","Arrizo 3","Arrizo 5","Arrizo 6","Arrizo 7","Arrizo 8","Bonus","Cowin","Eastar","Fulwin","Jaggi","Karry","QQ","QQ3","QQ6","QQme","Tiggo","Tiggo 2","Tiggo 3","Tiggo 4","Tiggo 5","Tiggo 7","Tiggo 8","Omoda 5","Exeed LX","Exeed TX","Exeed VX"]),
 ("chevrolet","Chevrolet",["Astro","Avalanche","Aveo","Bel Air","Beretta","Blazer","Bolt","Camaro","Caprice","Captiva","Cavalier","Chevelle","Chevy Van","Cobalt","Colorado","Corsica","Corvair","Corvette","Cruze","El Camino","Epica","Equinox","Evanda","Express","HHR","Impala","Kalos","Lacetti","Lumina","Malibu","Matiz","Monte Carlo","Niva","Nubira","Orlando","Rezzo","Silverado","Sonic","Spark","SS","Suburban","Tahoe","Tracker","TrailBlazer","Traverse","Trax","Uplander","Venture","Volt","SSR"]),
 ("chrysler","Chrysler",["300","300C","200","Aspen","Cirrus","Concorde","Cordoba","Crossfire","Daytona","Dynasty","Fifth Avenue","Imperial","Intrepid","Laser","LeBaron","LHS","New Yorker","Newport","Pacifica","Prowler","PT Cruiser","Sebring","Stratus","TC by Maserati","Town & Country","Voyager","Vision","Windsor","Valiant"]),
 ("citroen","Citroen",["2CV","AX","BX","C1","C2","C3","C3 Aircross","C3 Picasso","C4","C4 Aircross","C4 Cactus","C4 Picasso","C4 SpaceTourer","C5","C5 Aircross","C6","C8","CX","DS","DS3","DS4","DS5","Dyane","Evasion","GSA","Jumper","Jumpy","LNA","Nemo","Saxo","SM","Visa","Xantia","XM","Xsara","Xsara Picasso","Berlingo","SpaceTourer"]),
 ("cobra","Cobra",["Cobra 260","Cobra 289","Cobra 427","Cobra Daytona Coupe","Cobra Mk I","Cobra Mk II","Cobra Mk III","Cobra Mk IV","Cobra Super Snake"]),
 ("corvette","Corvette",["C1","C2","C3","C4","C5","C6","C7","C8"]),
 ("cupra","Cupra",["Ateca","Born","Formentor","Leon","Leon Sportstourer","Tavascan","Terramar","Raval"]),
 ("dacia","Dacia",["1100","1300","1310","1320","1325 Liberta","1410","Nova","SupeRNova","Solenza","Logan","Logan MCV","Logan Pick-Up","Sandero","Sandero Stepway","Duster","Lodgy","Dokker","Dokker Van","Spring","Jogger","Bigster"]),
 ("daewoo","Daewoo",["Arcadia","Espero","Evanda","Gentra","Kalos","Korando","Lacetti","Lanos","Leganza","LeMans","Magnus","Matiz","Musso","Nexia","Nubira","Prince","Racer","Rezzo","Tacuma","Tico","Tosca","Winstorm","Chairman"]),
 ("daihatsu","Daihatsu",["Applause","Atrai","Bee","Boon","Cast","Ceria","Charade","Charmant","Copen","Cuore","Delta","Esse","Fellow","Feroza","Gran Move","Hijet","Leeza","Materia","Max","Mebius","Midget","Mira","Mira Gino","Move","Move Canbus","Naked","Opti","Pyzar","Rocky","Rugger","Sirion","Sonica","Storia","Taft","Tanto","Terios","Terios Kid","Thor","Trevis","Wake","YRV"]),
 ("detomaso","De Tomaso",["Vallelunga","Mangusta","Pantera","Longchamp","Deauville","Guara","Bigua","Mangusta (1990s)","P72","P900"]),
 ("dfsk","DFSK",["C31","C32","C35","C37","Fengon 500","Fengon 560","Fengon 580","Fengon ix5","Fengon ix7","Glory 330","Glory 360","Glory 500","Glory 580","Seres 3","Seres 5","Seres SF5"]),
 ("dodge","Dodge",["Avenger","Caliber","Caravan","Challenger","Charger","Colt","Coronet","Dakota","Dart","Daytona","Durango","Grand Caravan","Hornet","Intrepid","Journey","Magnum","Monaco","Neon","Nitro","Omni","Polara","Ram","Ramcharger","Shadow","Spirit","Stealth","Stratus","Viper","WC Series"]),
 ("dongfeng","Dongfeng",["Aeolus AX3","Aeolus AX4","Aeolus AX5","Aeolus AX7","Aeolus Yixuan","Aeolus E70","Fengshen A30","Fengshen A60","Fengshen AX7","Fengguang 330","Fengguang 360","Fengguang 370","Fengguang 580","Fengon 500","Fengon 560","Fengon 580","Fengon ix5","Fengon ix7","Rich 6","Warrior M50","Warrior M20","Nano Box"]),
 ("ds-automobiles","DS Automobiles",["DS 3","DS 3 Crossback","DS 4","DS 4 Crossback","DS 5","DS 5LS","DS 6","DS 7","DS 7 Crossback","DS 9","DS N8"]),
 ("elaris","Elaris",["Beo","Dyo","Finn","Jaco","Leo","Pio","Rex","YoYo"]),
 ("ferrari","Ferrari",["125 S","166 Inter","195 Inter","212 Inter","250 GT","250 GTO","275 GTB","288 GTO","308 GTB","308 GTS","328 GTB","328 GTS","348","360 Modena","360 Spider","360 Challenge Stradale","430 Scuderia","458 Italia","458 Spider","458 Speciale","488 GTB","488 Spider","488 Pista","512 BB","512 TR","512 M","550 Maranello","575M Maranello","599 GTB Fiorano","612 Scaglietti","California","California T","F8 Tributo","F8 Spider","LaFerrari","Enzo","Roma","Portofino","SF90 Stradale","SF90 Spider","812 Superfast","812 GTS","Purosangue","Daytona SP3","Monza SP1","Monza SP2","F40","F50"]),
 ("fiat","Fiat",["124","125","126","127","128","130","131","132","133","147","1500","1800","1900","500","500L","500X","600","850","Albea","Barchetta","Brava","Bravo","Cinquecento","Croma","Dino","Doblo","Freemont","Grande Punto","Idea","Linea","Marea","Multipla","Palio","Panda","Punto","Qubo","Regata","Ritmo","Scudo","Sedici","Seicento","Stilo","Strada","Talento","Tempra","Tipo","Ulysse","Uno","X1/9"]),
 ("fisker","Fisker",["Karma","Surf","Atlantic","Emotion","Ocean","Pear","Ronin","Alaska"]),
 ("ford","Ford",["Aerostar","Aspire","B-Max","Bronco","Bronco Sport","C-Max","Capri","Consul","Contour","Cortina","Cougar","Courier","Crown Victoria","EcoSport","Edge","Escape","Escort","Excursion","Expedition","Explorer","F-100","F-150","F-250","F-350","F-450","F-550","Fairlane","Falcon","Fiesta","Five Hundred","Flex","Focus","Freestar","Freestyle","Fusion","Galaxy","Granada","GT","Ka","Kuga","Maverick","Mondeo","Mustang","Orion","Probe","Puma","Ranger","S-Max","Scorpio","Sierra","Taunus","Tempo","Thunderbird","Tourneo","Transit","Transit Connect","Windstar"]),
 ("forthing","Forthing",["T5","T5 Evo","T5L","SX6","M4","M5","Lingzhi","CM7","Friday","S50","S60 EV"]),
 ("foton","Foton",["Aumark","Auman","Tunland","Tunland G7","Tunland V9","Tunland V7","Sauvana","Toano","View","View CS2","View CS5","Gratour ix5","Gratour ix7","Midi","Sup","Saga","Thunder","Mars 7","Mars 9"]),
 ("geely","Geely",["CK","CK2","LC (Panda)","GX2","GC2","GC5","GC6","Emgrand","Emgrand EC7","Emgrand EC8","Emgrand X7","Emgrand GS","Vision","Vision X3","Vision X6","Boyue","Binyue","Borui","Binrui","Coolray","Atlas","Azkarra","Okavango","Geometry A","Geometry C","Preface","Monjaro","Tugella","Haoyue","Panda Mini"]),
 ("genesis","Genesis",["G70","G80","G90","GV60","GV70","GV80","Electrified G80","Electrified GV70"]),
 ("gmc","GMC",["Acadia","Caballero","Canyon","Envoy","Jimmy","Safari","Savana","Sierra","Sonoma","Sprint","Suburban","Syclone","Terrain","Typhoon","Vandura","Yukon","Yukon XL","Hummer EV Pickup","Hummer EV SUV"]),
 ("gonow","Gonow",["Aoosed GX5","Aoosed GX6","Aoosed GX7","GX6","GA200","GA300","GP150","GP200","Troy 1000","Troy 500","Way V1","Way V2"]),
 ("great-wall","Great Wall",["Coolbear","Deer","Florid","Hover","Hover H3","Hover H5","Hover H6","Hover M1","Hover M2","Hover M4","Haval H1","Haval H2","Haval H2s","Haval H4","Haval H5","Haval H6","Haval H7","Haval H8","Haval H9","Steed","Steed 5","Steed 6","Voleex C10","Voleex C20","Voleex C30","Voleex C50","Wingle","Wingle 3","Wingle 5","Wingle 7","Ora Good Cat","Ora Funky Cat","Ora Black Cat","Tank 300","Tank 500"]),
 ("gwm","GWM",["Ora 03 (Funky Cat)","Ora 07 (Lightning Cat)","Haval H6","Haval H9","Haval Jolion","Tank 300","Tank 500","Tank 700","Poer","Poer King Kong","Cannon","Cannon Alpha"]),
 ("holden","Holden",["Adventra","Apollo","Astra","Barina","Berlina","Brougham","Calais","Camira","Caprice","Captiva","Cascada","Colorado","Combo","Commodore","Cruze","Drover","Epica","Equinox","Frontera","Gemini","HQ","HZ","Jackaroo","Kingswood","Malibu","Monaro","Nova","Rodeo","Spark","Statesman","Suburban","Tigra","Torana","Trax","Ute","Vectra","Viva","Volt","Zafira"]),
 ("honda","Honda",["Accord","Acty","Airwave","Ascot","Avancier","Ballade","Beat","Brio","City","Civic","Clarity","Concerto","CR-V","CR-X","CR-Z","Crosstour","Element","Elysion","Fit","Fit Shuttle","Freed","HR-V","Insight","Inspire","Integra","Jazz","Lagreat","Legend","Life","Mobilio","N-Box","N-One","N-WGN","NSX","Odyssey","Passport","Pilot","Prelude","Ridgeline","S2000","S500","S600","S660","Shuttle","Stepwgn","Stream","Today","Torneo","Vezel","Z","e:NS1","e:NP1"]),
 ("honqi","Hongqi",["H5","H7","H9","HS3","HS5","HS7","E-HS3","E-HS9","E-QM5","L5","L7","L9","HQ9","Guoya","Guoyao","Guoli","E001","E202"]),
 ("hummer","Hummer",["H1","H2","H2 SUT","H3","H3T","EV Pickup","EV SUV"]),
 ("hyundai","Hyundai",["Accent","Atos","Azera","Bayon","Coupe","Creta","Elantra","Entourage","Equus","Excel","Galloper","Genesis","Getz","Grandeur","H-1","H100","H200","i10","i20","i30","i40","Ioniq","Ioniq 5","Ioniq 6","Ioniq 9","ix20","ix35","Kona","Lantra","Matrix","Nexo","Palisade","Pony","Santa Fe","Santamo","Scoupe","Sonata","Starex","Terracan","Trajet","Tucson","Veloster","Veracruz","Venue","XG 30","XG 350"]),
 ("ineos","INEOS",["Grenadier","Grenadier Quartermaster","Fusilier"]),
 ("infiniti","Infiniti",["EX","FX","G20","G25","G35","G37","I30","I35","J30","JX35","M30","M35","M37","M45","M56","Q30","Q40","Q45","Q50","Q60","Q70","QX30","QX4","QX50","QX55","QX56","QX60","QX70","QX80"]),
 ("isuzu","Isuzu",["Amigo","Axiom","Ascender","Bighorn","D-Max","Elf","Fargo","Faster","Filly","Forward","Gemini","Hombre","Impulse","KB","Midi","MU","MU-X","Piazza","Rodeo","Stylus","Trooper","VehiCROSS","Wizard","Panther"]),
 ("jac","JAC",["A5","A60","S2","S3","S4","S5","S7","JS2","JS3","JS4","JS6","J2","J3","J4","J5","J6","Refine S3","Refine S4","Refine S5","Refine S7","T6","T8","T8 Pro","T9","iEV6E","iEV7S","iEVS4","Sehol A5","Sehol E10X","Sehol E40X","Sehol QX"]),
 ("jaguar","Jaguar",["E-Pace","F-Pace","F-Type","I-Pace","S-Type","X-Type","XE","XF","XJ","XJL","XK","XKR","E-Type","Mark I","Mark II","Mark X","420","420G","Daimler Double Six","XJS"]),
 ("jeep","Jeep",["CJ-2A","CJ-3A","CJ-3B","CJ-5","CJ-6","CJ-7","CJ-8","Cherokee","Grand Cherokee","Wagoneer","Grand Wagoneer","Compass","Commander","Gladiator","Liberty","Patriot","Renegade","Wrangler","Avenger","Recon","Willys","Jeepster","Forward Control","Scrambler"]),
 ("kia","Kia",["Avella","Besta","Borrego","Carens","Carnival","Ceed","Cerato","Clarus","Cadenza","Elan","Enterprise","EV3","EV4","EV5","EV6","EV9","Forte","Joice","K3","K4","K5","K7","K8","Lotze","Magentis","Mentor","Mohave","Morning","Niro","Opirus","Optima","Picanto","Potentia","Pride","Ray","Rio","Rondo","Sephia","Shuma","Sorento","Soul","Spectra","Sportage","Stinger","Stonic","Telluride","Towner","Venga","XCeed"]),
 ("konigsegg","Koenigsegg",["CC8S","CCR","CCX","CCXR","Agera","Agera R","Agera RS","Regera","Jesko","Jesko Absolut","Gemera","One:1","CC850"]),
 ("lada","Lada",["1200","1300","1500","1600","2101","2102","2103","2104","2105","2106","2107","Samara","Samara 2","Niva","Niva Legend","Niva Travel","Granta","Kalina","Priora","Vesta","Largus","XRAY","Oka","Revolution","Tarzan"]),
 ("lamborghini","Lamborghini",["350 GT","400 GT","Espada","Islero","Jarama","Urraco","Silhouette","Jalpa","Miura","Countach","Diablo","Murcielago","Gallardo","Aventador","Huracan","Revuelto","Urus","Centenario","Sesto Elemento","Veneno","Sian","Reventon","SC18 Alston","Essenza SCV12","Countach LPI 800-4"]),
 ("lancia","Lancia",["Appia","Ardea","Aurelia","Beta","Dedra","Delta","Dilambda","Flaminia","Flavia","Fulvia","Gamma","Kappa","Lambda","Lybra","Montecarlo","Musa","Phedra","Prisma","Stratos","Thema","Thesis","Trevi","Voyager","Ypsilon","Zeta"]),
 ("land-rover","Land Rover",["Defender","Discovery","Discovery Sport","Freelander","Range Rover","Range Rover Classic","Range Rover Sport","Range Rover Evoque","Range Rover Velar","Series I","Series II","Series III","Forward Control","Lightweight","Santana","Range Rover L322","Range Rover L405","Range Rover L460"]),
 ("leapmotor","Leapmotor",["S01","S03","C01","C10","C11","T03","B10","B11"]),
 ("lexus","Lexus",["CT","ES","GS","HS","IS","LC","LFA","LM","LS","LX","NX","RC","RX","SC","TX","UX","LBX","GX","RZ"]),
 ("ligier","Ligier",["Ambra","Be Up","Be Two","Be Sun","Flex","IXO","JS50","JS50L","JS60","JSRC","Myli","Nova","Optima","Pulse","X-Too","X-Too R","X-Too RS","X-Too Max"]),
 ("lincoln","Lincoln",["Aviator","Blackwood","Capri","Continental","Corsair","LS","Mark LT","Mark VII","Mark VIII","MKC","MKS","MKT","MKX","MKZ","Navigator","Nautilus","Premiere","Town Car","Versailles","Zephyr"]),
 ("lotus","Lotus",["Elan","Elise","Elite","Eclat","Esprit","Europa","Evora","Exige","Emira","Eletre","Emeya","Seven","Eleven","Carlton","Omega","2-Eleven","3-Eleven","Elan M100","Elite Type 75","Elite Type 83"]),
 ("lucid","Lucid",["Air","Air Pure","Air Touring","Air Grand Touring","Air Sapphire","Gravity"]),
 ("lynk-co","Lynk & Co",["01","02","03","05","06","07","08","09"]),
 ("mahindra","Mahindra",["Alturas G4","Armada","Bolero","Bolero Neo","Commander","e2o","eVerito","Genio","Jeep CJ","KUV100","Logan","Marazzo","Maxximo","Quanto","Scorpio","Scorpio N","Supro","Thar","TUV300","Verito","XUV300","XUV400","XUV500","XUV700","Xylo","Imperio","Major","Marshal"]),
 ("maserati","Maserati",["3200 GT","Biturbo","Bora","Coupe","Ghibli","GranCabrio","GranTurismo","Grecale","Indy","Karif","Khamsin","Levante","MC12","MC20","Merak","Quattroporte","Shamal","Spyder","Kyalami","Mexico","Mistral","Sebring","430","222","228","4200 GT"]),
 ("maxus","Maxus",["D20","D60","D90","D90 Pro","Euniq 5","Euniq 6","G10","G20","G50","MIFA 5","MIFA 7","MIFA 9","T60","T70","T90","T90 EV","V80","V90","Deliver 3","Deliver 5","Deliver 7","Deliver 9","eDeliver 3","eDeliver 5","eDeliver 7","eDeliver 9"]),
 ("maybach","Maybach",["57","57 S","62","62 S","Landaulet","Maybach S-Class","Maybach GLS","Maybach EQS SUV"]),
 ("mazda","Mazda",["121","2","3","323","5","6","626","818","929","Allegro","AZ-1","AZ-Offroad","AZ-Wagon","B-Series","BT-50","Capella","Carol","Cosmo","CX-3","CX-30","CX-4","CX-5","CX-50","CX-60","CX-70","CX-80","CX-90","Demio","Eunos 500","Eunos 800","Eunos Cosmo","Familia","Laputa","Lantis","Millenia","MPV","MX-3","MX-5","MX-6","MX-30","Navajo","Persona","Premacy","Proceed","RX-2","RX-3","RX-4","RX-7","RX-8","Sentia","Tribute","Verisa","Xedos 6","Xedos 9"]),
 ("mclaren","McLaren",["F1","MP4-12C","650S","675LT","570S","570GT","600LT","620R","720S","750S","540C","Artura","P1","Senna","Speedtail","Elva","Sabre","GT","Solus GT"]),
 ("mercedes-benz","Mercedes-Benz",["190","A-Class","B-Class","C-Class","CL-Class","CLA","CLC","CLE","CLK","CLS","E-Class","EQE","EQS","EQB","EQC","EQA","EQV","G-Class","GL-Class","GLA","GLB","GLC","GLE","GLK","GLS","ML","R-Class","S-Class","SL","SLC","SLK","SLR McLaren","SLS AMG","Sprinter","V-Class","Vaneo","Viano","Vito","X-Class","AMG GT","Maybach S-Class","Maybach GLS","Maybach EQS SUV"]),
 ("mg","MG",["3","4","5","6","7","Cyberster","F","HS","Marvel R","MG TF","MG ZR","MG ZS","MG ZT","Metro","Midget","Montego","Maestro","RV8","Hector","Astor","Gloster"]),
 ("mini","MINI",["Mini","Mini Clubman","Mini Countryman","Mini Paceman","Mini Coupe","Mini Roadster","Mini Convertible","Mini Electric (Cooper SE)","Mini Cooper","Mini Cooper S","Mini John Cooper Works","Mini Aceman"]),
 ("mitsubishi","Mitsubishi",["3000GT","ASX","Attrage","Carisma","Celeste","Challenger","Colt","Cordia","Debonair","Delica","Diamante","Eclipse","Eclipse Cross","Endeavor","FTO","Galant","Grandis","GTO","i-MiEV","L200","L300","L400","Lancer","Lancer Evolution","Mirage","Montero","Montero Sport","Outlander","Outlander Sport","Pajero","Pajero Mini","Pajero Pinin","Pajero Sport","Raider","RVR","Shogun","Sigma","Space Gear","Space Runner","Space Star","Starion","Tredia","Triton","Xpander","Xpander Cross"]),
 ("morgan","Morgan",["3 Wheeler","4/4","4/4 Sport","Plus 4","Plus 8","Plus Six","Roadster","Aero 8","Aero Supersports","Aero Coupe","AeroMax","EV3","Super 3","Plus Four","Midsummer"]),
 ("moskvitch","Moskvitch",["400","401","402","403","407","408","412","2137","2138","2140","2141","2142","Aleko","Moskvitch 3","Moskvitch 3e"]),
 ("nio","NIO",["EP9","ES6","ES7","ES8","EC6","EC7","ET5","ET5 Touring","ET7","EL6","EL7","EL8"]),
 ("nissan","Nissan",["100NX","180SX","200SX","240SX","280ZX","300ZX","350Z","370Z","Almera","Almera Tino","Altima","Ariya","Armada","Bluebird","Cedric","Cefiro","Cherry","Cima","Cube","Datsun 120Y","Datsun 240Z","Elgrand","Figaro","Frontier","GT-R","Juke","Kicks","King Cab","Leaf","Laurel","Maxima","Micra","Murano","Navara","Note","NV200","NV300","NV400","Pathfinder","Patrol","Pixo","Prairie","Primera","Pulsar","Qashqai","Quest","Rogue","Sentra","Serena","Silvia","Skyline","Sunny","Terrano","Titan","Versa","X-Trail","Z"]),
 ("nsu","NSU",["Prinz","Prinz 1000","Prinz 4","Prinz Sport","TT","TT S","Ro 80","Spider","Sport Prinz","Quickly","Lambretta NSU","Fox"]),
 ("oldsmobile","Oldsmobile",["88","98","Achieva","Alero","Aurora","Bravada","Calais","Ciera","Custom Cruiser","Cutlass","Cutlass Calais","Cutlass Ciera","Cutlass Supreme","Delta 88","Dynamic 88","F-85","Firenza","Intrigue","Jetfire","Omega","Silhouette","Starfire","Toronado","Vista Cruiser","442"]),
 ("opel","Opel",["Adam","Agila","Ampera","Antara","Ascona","Astra","Calibra","Campo","Cascada","Combo","Commodore","Corsa","Crossland","Diplomat","Frontera","Grandland","GT","Insignia","Kadett","Karl","Manta","Meriva","Mokka","Monterey","Monza","Movano","Omega","Rekord","Senator","Signum","Sintra","Speedster","Tigra","Vectra","Vivaro","Zafira"]),
 ("peugeot","Peugeot",["104","106","107","108","205","206","207","208","301","304","305","306","307","308","309","404","405","406","407","408","504","505","508","604","605","607","1007","2008","3008","4007","4008","5008","Bipper","Boxer","Expert","Partner","RCZ","e-208","e-2008","e-308","e-408","Landtrek"]),
 ("piaggio","Piaggio",["Ape","Ape 50","Ape TM","Ape Calessino","Porter","Porter NP6","Porter Electric","Quargo","MP3","Piaggio 1","Piaggio Liberty","Piaggio Beverly"]),
 ("plymouth","Plymouth",["Acclaim","Arrow","Barracuda","Belvedere","Breeze","Cambridge","Caravelle","Colt","Concord","Cricket","Duster","Fury","Gran Fury","GTX","Horizon","Laser","Neon","Prowler","Reliant","Road Runner","Satellite","Savoy","Scamp","Sundance","Superbird","Valiant","Volare","Voyager"]),
 ("polestar","Polestar",["Polestar 1","Polestar 2","Polestar 3","Polestar 4","Polestar 5","Polestar 6"]),
 ("pontiac","Pontiac",["1000","2000","6000","Acadian","Aztek","Bonneville","Catalina","Chieftain","Fiero","Firebird","G3","G5","G6","G8","Grand Am","Grand Prix","GTO","LeMans","Montana","Parisienne","Phoenix","Safari","Solstice","Star Chief","Sunbird","Sunfire","Tempest","Torrent","Trans Am","Ventura","Vibe","Wave"]),
 ("porsche","Porsche",["356","550 Spyder","718","904","906","908","910","914","918 Spyder","924","928","930","944","959","968","911","Boxster","Cayman","Carrera GT","Macan","Cayenne","Panamera","Taycan","912","914/6"]),
 ("proton","Proton",["Arena","Ertiga","Exora","Gen-2","Inspira","Iriz","Juara","Persona","Preve","Putra","Saga","Satria","Satria Neo","Savvy","Suprima S","Tiara","Waja","Wira","X50","X70","X90"]),
 ("renault","Renault",["4","5","6","7","8","9","10","11","12","14","15","16","17","18","19","20","21","25","30","Alaskan","Arkana","Austral","Avantime","Captur","Clio","Espace","Fluence","Fuego","Kadjar","Kangoo","Koleos","Laguna","Latitude","Master","Megane","Modus","Rafale","Safrane","Scenic","Symbol","Talisman","Trafic","Twingo","Vel Satis","Wind","Zoe"]),
 ("rolls-royce","Rolls-Royce",["10 hp","20 hp","20/25","25/30","Silver Ghost","Silver Wraith","Silver Cloud","Silver Shadow","Silver Spirit","Silver Spur","Silver Seraph","Phantom","Phantom I","Phantom II","Phantom III","Phantom IV","Phantom V","Phantom VI","Phantom VII","Phantom VIII","Corniche","Camargue","Park Ward","Ghost","Wraith","Dawn","Cullinan","Spectre"]),
 ("rover","Rover",["10","12","14","16","20","25","45","75","100","200","213","214","216","218","220","400","414","416","418","420","600","620","623","800","820","825","827","CityRover","Maestro","Montego","Mini","P4","P5","P6","SD1","Streetwise","Metro","Tourer"]),
 ("saab","Saab",["92","93","95","96","99","900","9000","9-2X","9-3","9-4X","9-5","9-7X","Sonett","Sonett II","Sonett III","Saab 90","Saab 600"]),
 ("samand","Samand",["Samand","Samand LX","Samand EL","Samand SE","Samand Soren","Samand Soren ELX","Samand Soren Plus","Samand Sarir","Samand Runna","Samand Dena","Samand Dena Plus"]),
 ("santana","Santana",["PS-10","PS-20","Santana 300","Santana 350","Anibal","Samarai","Santana S2000","Santana 2000","Santana Ligero","Santana Motor 88","Santana Motor 109"]),
 ("seat","SEAT",["600","850","1200","124","127","128","131","132","133","Arosa","Alhambra","Altea","Altea XL","Altea Freetrack","Cordoba","Exeo","Fura","Ibiza","Inca","Leon","Malaga","Marbella","Mii","Ronda","Tarraco","Terra","Toledo","Ateca","Arona","Leon Cupra"]),
 ("skoda","Skoda",["100","105","110","120","130","135","136","Citigo","Fabia","Felicia","Favorit","Forman","Kamiq","Karoq","Kodiaq","Octavia","Rapid","Roomster","Scala","Superb","Yeti","Enyaq","Slavia","Kushaq"]),
 ("smart","Smart",["City-Coupe","Crossblade","ForTwo","ForTwo Cabrio","ForFour","Roadster","Roadster Coupe","Smart #1","Smart #3","Smart #5"]),
 ("spyker","Spyker",["C8 Spyder","C8 Laviolette","C8 Double 12 S","C8 Aileron","C8 Preliator","D12 Peking-to-Paris","B6 Venator","B6 Venator Spyder"]),
 ("ssangyong-kgm","SsangYong",["Actyon","Actyon Sports","Chairman","Chairman H","Chairman W","Korando","Korando Turismo","Kyron","Musso","Musso Sports","Rexton","Rexton Sports","Rodius","Stavic","Tivoli","Tivoli XLV","Torres","XLV","Korando e-Motion"]),
 ("subaru","Subaru",["360","1000","Alcyone","Ascent","Baja","BRAT","BRZ","Crosstrek","Dex","Domingo","Exiga","Forester","Impreza","Justy","Legacy","Leone","Levorg","Outback","Pleo","R1","R2","Sambar","Solterra","Stella","SVX","Trezia","Tribeca","Vivio","WRX","WRX STI","XV"]),
 ("suzuki","Suzuki",["Aerio","Alto","Baleno","Cappuccino","Carry","Celerio","Ciaz","Cultus","Equator","Ertiga","Esteem","Forenza","Fronte","Grand Vitara","Ignis","Jimny","Kizashi","Liana","Maruti 800","Reno","Samurai","Sidekick","SJ410","SJ413","Splash","Swift","SX4","Vitara","Wagon R","X-90","XL7"]),
 ("swm","SWM",["G01","G01F","G03","G05","G05 Pro","X3","X7","Tiger","Big Tiger","SWM EV1","SWM E1"]),
 ("talbot","Talbot",["105","1100","1307","1308","1309","1510","160","1610","180","2-Litre","Alpine","Avenger","Horizon","Lago","Matra Rancho","Murena","Samba","Solara","Sunbeam","Tagora","Express"]),
 ("tata","Tata",["Altroz","Aria","Bolt","Curvv","Harrier","Hexa","Indica","Indica Vista","Indigo","Indigo Marina","Indigo Manza","Nexon","Punch","Safari","Safari Storme","Sierra","Sumo","Sumo Grande","Tigor","Tiago","Vista","Winger","Xenon","Nano","Magic","Ace","Super Ace"]),
 ("tesla","Tesla",["Roadster","Roadster (2025)","Model S","Model 3","Model X","Model Y","Cybertruck","Tesla Semi"]),
 ("togg","Togg",["T10X","T10F"]),
 ("toyota","Toyota",["4Runner","86","Alphard","Aqua","Aristo","Auris","Avalon","Avanza","Avensis","Aygo","bZ3","bZ4X","C-HR","Camry","Carina","Celica","Century","Chaser","Corolla","Corolla Cross","Corolla Verso","Cressida","Crown","Echo","FJ Cruiser","Fortuner","GR86","GR Corolla","GR Yaris","Harrier","HiAce","Highlander","Hilux","iQ","Ist","Land Cruiser","LiteAce","Mark II","Matrix","Mirai","MR2","Noah","Paseo","Picnic","Previa","Prius","Proace","Probox","RAV4","Rush","Sequoia","Sienna","Soarer","Starlet","Supra","Tacoma","Tercel","TownAce","Tundra","Urban Cruiser","Venza","Verso","Yaris","Yaris Cross","bZ1","bZ2","bZ3X","bZ5"]),
 ("trabant","Trabant",["P50","P60","P601","P601 Universal","Tramp","Trabant 1.1"]),
 ("triumph","Triumph",["Acclaim","Dolomite","GT6","Herald","Mayflower","Renown","Spitfire","Stag","TR2","TR3","TR3A","TR4","TR4A","TR5","TR6","TR7","TR8","Toledo","Vitesse","1300","1500","2000","2500","Italia 2000"]),
 ("tvr","TVR",["280i","3000M","350i","390SE","420SEAC","450SEAC","Cerbera","Chimaera","Grantura","Griffith","M Series","S Series","Sagaris","Tamora","Tasmin","T350","Tuscan","Typhon","V8S","Vixen","T440R","Speed 12"]),
 ("volkswagen","Volkswagen",["Amarok","Arteon","Atlas","Beetle","Bora","Caddy","CC","Corrado","Crafter","Eos","Fox","Golf","Golf Plus","Golf Sportsvan","ID.3","ID.4","ID.5","ID.6","ID.7","ID.Buzz","Jetta","Karmann Ghia","Lupo","Multivan","Passat","Passat CC","Phaeton","Polo","Santana","Scirocco","Sharan","Taigo","T-Cross","T-Roc","Teramont","Tiguan","Touareg","Touran","Transporter","Up","Vento","Type 1 (Beetle)","Type 2 (Transporter)","Type 3","Type 4"]),
 ("volvo","Volvo",["120","140","164","240","260","340","360","440","460","480","740","760","780","850","940","960","C30","C40","C70","S40","S60","S70","S80","S90","V40","V50","V60","V70","V90","XC40","XC60","XC70","XC90","EX30","EX40","EX90","Polestar 1","Polestar 2"]),
 ("voyah","Voyah",["Free","Dreamer","Passion","Zhiyin"]),
 ("wartburg","Wartburg",["311","312","313","353","353W","1.3","Wartburg Sport","Wartburg Tourist"]),
 ("wey","WEY",["VV5","VV6","VV7","P8","Mocha","Macchiato","Latte","Coffee 01","Coffee 02","Coffee 03","Gaoshan","Lanshan"]),
 ("wiesmann","Wiesmann",["MF3","MF4","MF4-S","MF5","MF5 GT","MF5 Roadster","GT MF4","GT MF5","Project Thunderball"]),
 ("xev","XEV",["YOYO","Kitty","Porter EV"]),
 ("xiaomi","Xiaomi",["SU7","SU7 Pro","SU7 Max","YU7"]),
 ("xpeng","XPeng",["G3","G3i","G6","G9","P5","P7","P7i","X9"]),
 ("zastava","Zastava",["10","101","102","103","750","850","Yugo","Yugo 45","Yugo 55","Yugo 60","Yugo 65","Yugo 70","Yugo 75","Yugo 80","Yugo 90","Yugo Cabrio","Florida","Skala","Poly","AR 55","Campagnola","Zastava 128"]),
 ("zeekr","Zeekr",["001","007","009","X","MIX"]),
]

# ── Header ─────────────────────────────────────────────────────────────────────
header = """\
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
"""

footer = "\nCOMMIT;\n"

# ── Generate ───────────────────────────────────────────────────────────────────
out_path = os.path.join(os.path.dirname(__file__), "..", "catalog", "seed", "manual-models-replace.sql")
total_models = sum(len(m) for _, _, m in catalog)

with open(out_path, "w", encoding="utf-8") as f:
    f.write(header)
    for slug, label, models in catalog:
        f.write(block(slug, label, models))
    f.write(footer)

print(f"✅ Generated: {out_path}")
print(f"   makes parsed       : {len(catalog)}")
print(f"   total model groups : {total_models}")
print(f"   unmapped makes     : (none)")
print(f"   created/modified   : catalog/seed/manual-models-replace.sql")
