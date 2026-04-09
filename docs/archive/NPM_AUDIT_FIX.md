ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# npm audit Fix - Rješavanje glob Ranjivosti

## Šta je urađeno

Dodao sam `overrides` sekciju u `package.json` da forsiram sigurnu verziju `glob` paketa bez prelaska na Next 15/16.

## Izmjene u package.json

```json
{
  "overrides": {
    "glob": "^10.5.0"
  }
}
```

## Zašto je ovo sigurno?

1. **Ostajemo na Next 14.2.35** - Nema breaking changes
2. **Ostajemo na ESLint 8** - Nema potrebe za ESLint 9+
3. **npm overrides** - Forsira sigurnu verziju glob-a za SVE dependency-je u stablu
4. **glob 10.5.0** - Najnovija stabilna verzija koja rješava poznate ranjivosti

## Šta radi `overrides`?

`overrides` polje u package.json omogućava da forsiraš specifičnu verziju paketa za cijelo dependency stablo. Ovo znači:
- Ako bilo koji paket (Next.js, ESLint, itd.) koristi staru verziju glob-a, npm će je zamijeniti sa 10.5.0
- Kompatibilno je sa npm 8.3.0+
- Ne mijenja direktne dependencies, samo forsira verziju za transitive dependencies

## Koraci za primjenu

### 1. Obriši postojeće instalacije
```bash
rm -rf node_modules package-lock.json
```

### 2. Instaliraj sa novim overrides
```bash
npm install
```

### 3. Provjeri glob verziju
```bash
npm ls glob
```

**Očekivani output:**
```
autopost-mvp@0.1.0 /Users/azurfaic/Desktop/OLX2
├─┬ eslint-config-next@14.2.35
│ └─┬ @rushstack/eslint-patch@1.10.4
│   └── glob@10.5.0 deduped
├─┬ next@14.2.35
│ └─┬ @next/env@14.2.35
│   └── glob@10.5.0 deduped
└── glob@10.5.0
```

Sve instance glob-a trebaju biti **10.5.0** ili novije.

### 4. Provjeri npm audit
```bash
npm audit
```

**Očekivani rezultat:**
- High ranjivosti za glob CLI trebaju biti riješene
- Moguće su još neke low/moderate ranjivosti (normalno)
- Ako ima još high ranjivosti, nisu vezane za glob

### 5. (Opciono) Detaljniji audit
```bash
npm audit --json > audit-report.json
```

## Ako npm audit i dalje prijavljuje glob

### Dijagnostika
```bash
# Vidi sve verzije glob-a u stablu
npm ls glob --all

# Vidi ko povlači staru verziju
npm why glob
```

### Dodatne korekcije (ako je potrebno)

Ako neki paket i dalje povlači staru verziju, možeš dodati specifičnije overrides:

```json
{
  "overrides": {
    "glob": "^10.5.0",
    "eslint": {
      "glob": "^10.5.0"
    },
    "next": {
      "glob": "^10.5.0"
    }
  }
}
```

## Alternativni pristup (ako overrides ne radi)

Ako npm overrides ne rješava problem (npr. neki paket ima peerDependency na staru verziju):

### 1. Dodaj glob kao direktnu dev dependency
```json
{
  "devDependencies": {
    "glob": "^10.5.0"
  }
}
```

### 2. Koristi resolutions (ako koristiš yarn)
```json
{
  "resolutions": {
    "glob": "^10.5.0"
  }
}
```

## Provjera kompatibilnosti

Nakon instalacije, testiraj da sve radi:

```bash
# Build test
npm run build

# Lint test
npm run lint

# Dev server test
npm run dev
```

Sve bi trebalo raditi normalno jer glob 10.x je backward compatible sa 7.x/8.x API-jem.

## Zašto NE koristimo npm audit fix --force?

`npm audit fix --force` može:
- ❌ Automatski upgradovati Next.js na 15/16
- ❌ Upgradovati ESLint na 9+ (breaking changes)
- ❌ Uvesti breaking changes u druge pakete
- ❌ Pokvariti postojeći kod

Naš pristup sa `overrides`:
- ✅ Precizna kontrola nad verzijama
- ✅ Ostajemo na Next 14.x
- ✅ Ostajemo na ESLint 8.x
- ✅ Rješavamo samo glob ranjivost
- ✅ Nema breaking changes

## Verifikacija uspjeha

Nakon `npm install`, provjeri:

1. **package.json** - Verzije Next i ESLint nepromijenjene
   ```json
   "next": "^14.2.35",
   "eslint-config-next": "^14.2.35"
   ```

2. **npm ls glob** - Sve instance glob-a su 10.5.0+

3. **npm audit** - High ranjivosti za glob riješene

4. **npm run build** - Build prolazi bez grešaka

5. **npm run dev** - Dev server radi normalno

## Dodatne napomene

### Verzija glob-a
- **glob 7.x** - Stara verzija sa poznatim ranjivostima
- **glob 8.x** - Poboljšanja, ali još uvijek ima problema
- **glob 10.x** - Najnovija, sve ranjivosti riješene, backward compatible

### npm overrides vs resolutions
- **overrides** - npm 8.3.0+ (standardno)
- **resolutions** - Yarn specifično
- **pnpm** - Koristi `pnpm.overrides`

### Kompatibilnost
glob 10.5.0 je kompatibilan sa:
- ✅ Next.js 14.x
- ✅ ESLint 8.x
- ✅ Sve moderne build tools
- ✅ Node.js 16+

## Troubleshooting

### Problem: npm install pada
**Rješenje:** Provjeri npm verziju
```bash
npm --version  # Treba biti 8.3.0+
```

### Problem: glob i dalje stara verzija
**Rješenje:** Obriši cache
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Problem: Build pada nakon izmjene
**Rješenje:** Provjeri da li neki paket ima strict peerDependency
```bash
npm ls glob --all
# Traži pakete sa "UNMET PEER DEPENDENCY"
```

## Zaključak

Ovaj pristup:
- ✅ Rješava glob ranjivosti
- ✅ Održava Next 14.x
- ✅ Održava ESLint 8.x
- ✅ Nema breaking changes
- ✅ Siguran za production

Slijedi korake iznad i glob ranjivosti bi trebale biti riješene!
