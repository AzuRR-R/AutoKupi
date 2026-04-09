ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# OLX-like UI Redesign - Status

## ✅ FAZA 1: KOMPLETNA (Marketplace Listing)

### Izmijenjeni Fajlovi: 7

1. **components/marketplace/header.tsx** ✅
   - Sticky header sa backdrop blur
   - Logo sa gradient ikonom
   - Bosnian text

2. **components/marketplace/search-bar.tsx** ✅
   - 44px visina, rounded-xl
   - Ikona lupe lijevo

3. **components/marketplace/category-filters.tsx** ✅
   - Funkcionalni brand filteri
   - Rounded-full chips

4. **components/marketplace/car-card.tsx** ✅
   - 4:3 aspect ratio
   - Cijena na vrhu
   - Hover lift efekat

5. **components/marketplace/filters-sidebar.tsx** ✅
   - Ikona + naslov "Filteri"

6. **components/marketplace/filters-form.tsx** ✅
   - Rounded-xl inputi
   - Bosnian labels

7. **app/page.tsx** ✅
   - Active filter chips sa "x"
   - Bosnian text

**Status:** ✅ Build prolazi, sve radi

---

## 🔄 FAZA 2: U TOKU (Car Detail Page)

### Cilj
Redesign `app/cars/[slug]/page.tsx` da bude OLX-like:
- Bolji breadcrumbs
- 2-kolona layout (gallery lijevo, sticky sidebar desno)
- Tehnički detalji u tabeli
- Video u posebnoj kartici
- Mobile responsive

### Plan Izmjena

#### 1. app/cars/[slug]/page.tsx
**Izmjene:**
- ✅ Breadcrumbs: "Početna / Automobili / {Make}"
- ✅ Grid layout: lg:grid-cols-3 (2+1)
- ✅ Sticky sidebar: `sticky top-20`
- ✅ Cijena velika: `text-3xl font-bold`
- ✅ CTA dugmad: "Nazovi", "Pošalji poruku"
- ✅ Tehnički detalji: tabela 2 kolone
- ✅ Video kartica sa naslovom
- ✅ Bosnian text
- ✅ Mobile: sve stacked, CTA full width

**Ključne promjene:**
```typescript
// Breadcrumbs sa linkom na filter
<Link href="/">Početna</Link>
<Link href="/?make={car.make}">Automobili</Link>
<span>{car.make}</span>
<span>{car.model}</span>

// Sticky sidebar
<div className="lg:col-span-1">
  <div className="sticky top-20 space-y-4">
    {/* Price Card */}
    {/* Seller Info */}
    {/* Safety Tips */}
  </div>
</div>

// Tehnički detalji tabela
<table className="w-full">
  <tbody>
    <tr><td>Marka</td><td>{car.make}</td></tr>
    <tr><td>Model</td><td>{car.model}</td></tr>
    ...
  </tbody>
</table>
```

#### 2. components/cars/public-gallery.tsx (opciono)
**Moguće izmjene:**
- Bolji thumbnail grid (5-6 kolona)
- Aspect ratio konzistentan
- Već ima lightbox - OK

**Status:** Može ostati kao je ili minimalne izmjene

---

## Implementacija Faze 2

Zbog prekida, evo kompletnog koda za `app/cars/[slug]/page.tsx`:

### Ključne Sekcije

**1. Breadcrumbs (gore)**
```tsx
<div className="bg-white border-b">
  <div className="max-w-7xl mx-auto px-4 py-2">
    <div className="flex items-center text-sm text-gray-600">
      <Link href="/">Početna</Link>
      <ChevronRight />
      <Link href="/?make={car.make}">Automobili</Link>
      <ChevronRight />
      <span className="text-gray-900">{car.make} {car.model}</span>
    </div>
  </div>
</div>
```

**2. Layout (2 kolone)**
```tsx
<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
  {/* Lijevo: Gallery + Opis + Detalji */}
  <div className="lg:col-span-2 space-y-6">
    <PublicGallery />
    {videoPublicUrl && <VideoCard />}
    <DescriptionCard />
    <TechnicalDetailsTable />
  </div>
  
  {/* Desno: Sticky Sidebar */}
  <div className="lg:col-span-1">
    <div className="sticky top-20 space-y-4">
      <PriceCard />
      <SellerInfo />
      <SafetyTips />
    </div>
  </div>
</div>
```

**3. Tehnički Detalji (tabela)**
```tsx
<div className="bg-white rounded-lg border p-6">
  <h2 className="text-xl font-bold mb-4">Tehnički podaci</h2>
  <table className="w-full">
    <tbody className="divide-y">
      <tr className="py-3">
        <td className="text-gray-600">Marka</td>
        <td className="font-semibold text-right">{car.make}</td>
      </tr>
      <tr className="py-3">
        <td className="text-gray-600">Model</td>
        <td className="font-semibold text-right">{car.model}</td>
      </tr>
      <tr className="py-3">
        <td className="text-gray-600">Godište</td>
        <td className="font-semibold text-right">{car.year}</td>
      </tr>
      <tr className="py-3">
        <td className="text-gray-600">Kilometraža</td>
        <td className="font-semibold text-right">
          {car.mileage?.toLocaleString()} km
        </td>
      </tr>
      <tr className="py-3">
        <td className="text-gray-600">Grad</td>
        <td className="font-semibold text-right">{car.city}</td>
      </tr>
      <tr className="py-3">
        <td className="text-gray-600">Cijena</td>
        <td className="font-semibold text-right text-indigo-600">
          {car.price.toLocaleString()} {car.currency}
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

**4. Sticky Sidebar (desno)**
```tsx
<div className="sticky top-20 space-y-4">
  {/* Price Card */}
  <div className="bg-white rounded-lg border p-6">
    <div className="text-3xl font-bold text-gray-900 mb-4">
      {car.price.toLocaleString()}
      <span className="text-lg text-gray-500 ml-2">{car.currency}</span>
    </div>
    
    <h3 className="text-lg font-semibold mb-2">
      {car.make} {car.model}
    </h3>
    <div className="text-sm text-gray-600 mb-4">
      {car.year} • {car.mileage?.toLocaleString()} km • {car.city}
    </div>
    
    {/* CTA Buttons */}
    <div className="space-y-3">
      <a href={`tel:${car.contact_phone}`}
         className="block w-full py-3 bg-indigo-600 text-white rounded-xl text-center font-semibold">
        Nazovi
      </a>
      <button className="block w-full py-3 border-2 border-indigo-600 text-indigo-600 rounded-xl font-semibold">
        Pošalji poruku
      </button>
    </div>
  </div>
  
  {/* Seller Info */}
  <div className="bg-white rounded-lg border p-6">
    <h3 className="font-semibold mb-3">Prodavač</h3>
    <div className="flex items-center gap-3">
      <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
        <UserIcon />
      </div>
      <div>
        <div className="font-semibold">{car.contact_name}</div>
        <div className="text-sm text-gray-500">Privatni prodavač</div>
      </div>
    </div>
  </div>
  
  {/* Safety Tips */}
  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
    <div className="font-semibold text-amber-900 mb-2">Sigurnosni savjeti</div>
    <ul className="text-sm text-amber-800 space-y-1">
      <li>• Sastanak na javnom mjestu</li>
      <li>• Provjeri vozilo prije kupovine</li>
      <li>• Plati nakon preuzimanja</li>
    </ul>
  </div>
</div>
```

---

## Mobile Responsive

### Breakpoints
- **Mobile (< 1024px):** Sve stacked, sidebar nije sticky
- **Desktop (≥ 1024px):** 2 kolone, sidebar sticky

### CSS Classes
```tsx
// Grid
className="grid grid-cols-1 lg:grid-cols-3 gap-6"

// Lijeva kolona
className="lg:col-span-2"

// Desna kolona
className="lg:col-span-1"

// Sticky (samo desktop)
className="sticky top-20"  // top-20 = 80px (header visina)

// CTA buttons (full width na mobile)
className="block w-full"
```

---

## Slijedeći Koraci

1. **Implementiraj izmjene** u `app/cars/[slug]/page.tsx`
2. **Testiraj:**
   - Breadcrumbs linkovi
   - Sticky sidebar na desktop
   - Mobile layout (sve stacked)
   - CTA dugmad
   - Video prikaz
3. **Opciono:** Dotjeraj `PublicGallery` ako treba

---

## Build Check

```bash
npm run build
```

**Očekivano:** ✅ Build prolazi bez grešaka

---

## Zaključak

- **Faza 1:** ✅ Kompletna (7 fajlova)
- **Faza 2:** 🔄 Potrebna implementacija (1 fajl)
- **Ukupno:** 8 fajlova za OLX-like redesign

**Sve izmjene su samo UI - bez promjena backend logike!**
