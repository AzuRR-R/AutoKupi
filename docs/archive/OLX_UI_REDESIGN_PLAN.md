ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# OLX.ba UI REDESIGN - DETALJNI PLAN

## FAZA 0 — BASELINE ✅
- [x] npm run build - PROŠAO USPJEŠNO
- [x] Provjera Next 15 kompatibilnosti - OK (params await-ani)

---

## FAZA 1 — MARKETPLACE LISTING PAGE (/)

### Informacije prikupljene iz postojećih fajlova:

**app/page.tsx:**
- Već koristi await searchParams ✅
- Ima filter chips sa X dugmetom
- Ima "Očisti sve" link
- Grid layout sa sidebar-om
- Empty states postoje

**components/marketplace/header.tsx:**
- Sticky header ✅
- Logo + naziv "AutoPost"
- Search bar (desktop centar, mobile ispod)
- "Postavi oglas" i "Moj profil" dugmad
- Koristi postojeće UI komponente (Button)

**components/marketplace/car-card.tsx:**
- Slika 4:3 aspect ratio ✅
- Cijena velika i vidljiva ✅
- Naslov: Make Model ✅
- Pod-linija: Year • Mileage • City ✅
- Video badge ✅
- Hover effects ✅

**components/marketplace/filters-form.tsx:**
- Svi potrebni filteri postoje (Marka, Model, Grad, Cijena, Godište, Has video) ✅
- Rounded-xl inputs ✅
- "Primijeni" i "Očisti" dugmad ✅
- Radi preko URL params ✅

### Potrebne izmjene za OLX feel:

#### 1. components/marketplace/header.tsx
**Trenutno:** Dobar layout, ali može biti više OLX-like
**Izmjene:**
- Promijeniti boju headera u OLX teal/cyan (#002F34 ili sličnu)
- Logo može biti jednostavniji
- Dodati "Prijava/Odjava" opciju (ako auth postoji)
- Tekst "Postavi oglas" → "Postavi oglas" (već OK)
- Tekst "Moj profil" → "Moji oglasi"

#### 2. components/marketplace/search-bar.tsx
**Potrebno provjeriti:** Visina, ikona, styling
**Izmjene:**
- Osigurati visinu ~44px
- Rounded-xl ✅ (vjerovatno već OK)
- Ikona lupe lijevo

#### 3. components/marketplace/filters-sidebar.tsx
**Trenutno:** Već sticky, dobra struktura
**Izmjene:**
- Možda dodati više OLX-like boje/spacing
- Provjeriti da li je sticky top-20 optimalno

#### 4. components/marketplace/car-card.tsx
**Trenutno:** Već vrlo dobar, OLX-like
**Izmjene:**
- Možda malo povećati shadow na hover
- Provjeriti da li je translate-y dovoljno vidljiv
- Možda dodati "ISTAKNUTO" badge za featured oglase (ako postoji u DB)

#### 5. app/page.tsx
**Trenutno:** Dobar layout
**Izmjene:**
- Provjeriti spacing između elemenata
- Možda dodati "X rezultata" tekst na bosanskom
- Filter chips već postoje i rade ✅
- Sort dropdown već postoji ✅

### Fajlovi za izmjenu u FAZI 1:
1. components/marketplace/header.tsx - OLX boje i tekst
2. components/marketplace/search-bar.tsx - provjera i minor tweaks
3. components/marketplace/car-card.tsx - minor polish
4. app/page.tsx - tekst na bosanskom, spacing

---

## FAZA 2 — CAR DETAIL PAGE (/cars/[slug])

### Informacije prikupljene:

**app/cars/[slug]/page.tsx:**
- Već koristi await params ✅
- Breadcrumbs postoje ✅
- Gallery lijevo, sidebar desno ✅
- Sticky sidebar ✅
- Sekcije: Opis, Tehnički podaci, Video, Prodavač, Sigurnosni savjeti ✅
- Mobile: stacked layout ✅
- Call button (tel:) ✅
- "Pošalji poruku" placeholder ✅
- "Podijeli" dugme ✅

### Potrebne izmjene za OLX feel:

#### 1. app/cars/[slug]/page.tsx
**Trenutno:** Vrlo dobar layout, već OLX-like
**Izmjene:**
- Promijeniti boje dugmadi da budu OLX-like (teal za primary)
- Provjeriti spacing i shadows
- Možda dodati "Broj pregleda" (ako postoji u DB)
- Provjeriti da li je gallery komponenta optimalna

#### 2. components/cars/public-gallery.tsx
**Potrebno provjeriti:** Lightbox, thumbnails, navigation
**Izmjene:**
- Osigurati da radi smooth lightbox
- Thumbnails ispod glavne slike
- Navigation arrows

### Fajlovi za izmjenu u FAZI 2:
1. app/cars/[slug]/page.tsx - boje, spacing, minor tweaks
2. components/cars/public-gallery.tsx - provjera i polish (ako treba)

---

## FAZA 3 — FINAL POLISH

### Globalni styling:
1. **Boje:**
   - Primary: OLX teal (#002F34 ili #23E5DB)
   - Secondary: Warm orange/yellow za CTA
   - Neutrals: Gray scale

2. **Spacing:**
   - Standardizovati gap-6, p-6, etc.
   - Consistent border-radius (rounded-xl)

3. **Shadows:**
   - shadow-sm za cards
   - shadow-xl za hover
   - shadow-lg za sticky elements

4. **Empty states:**
   - Već postoje ✅
   - Možda dodati ilustracije ili bolje ikone

5. **Responsive:**
   - Provjeriti 375px (iPhone SE)
   - Provjeriti 1920px (desktop)

### Fajlovi za izmjenu u FAZI 3:
1. app/globals.css - možda dodati custom OLX boje
2. tailwind.config.ts - custom colors
3. Sve komponente - final spacing/shadow check

---

## RIZICI I NAPOMENE:

1. **Auth sistem:** Ako ne postoji prava auth, "Prijava/Odjava" će biti placeholder
2. **Database fields:** Ako nema "featured" ili "views" u DB, ne možemo dodati te feature
3. **Existing functionality:** NE LOMITI postojeće funkcionalnosti (search, filters, video)
4. **Build:** Nakon svake izmjene MORA proći npm run build

---

## REDOSLIJED IZVRŠAVANJA:

### FAZA 1 (4 fajla):
1. components/marketplace/header.tsx
2. components/marketplace/search-bar.tsx  
3. components/marketplace/car-card.tsx
4. app/page.tsx

### FAZA 2 (1-2 fajla):
1. app/cars/[slug]/page.tsx
2. components/cars/public-gallery.tsx (samo ako treba)

### FAZA 3 (2-3 fajla):
1. tailwind.config.ts
2. app/globals.css
3. Final check svih komponenti

---

## OČEKIVANI REZULTAT:

- OLX.ba "feel" sa teal/cyan bojama
- Čista, moderna UI
- Sve funkcionalnosti rade
- Responsive na svim uređajima
- Build prolazi bez grešaka
- Tekst na bosanskom jeziku
