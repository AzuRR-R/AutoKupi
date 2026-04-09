ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Public Authentication - Changes Summary

## Files Changed

### Created (5 files)
1. **components/auth/sign-in-form.tsx** - Public login form (no useSearchParams, uses prop)
2. **components/auth/sign-up-form.tsx** - Public registration form
3. **app/sign-in/page.tsx** - Public login page (Server Component, passes redirect as prop)
4. **app/sign-up/page.tsx** - Public registration page
5. **components/marketplace/auth-buttons.tsx** - Dynamic auth UI for header

### Modified (3 files)
1. **components/marketplace/header.tsx**
   - Added `<AuthButtons />` component
   - Changed logo gradient from indigo/purple to teal/cyan
   - Changed "Postavi oglas" button to teal colors
   - Removed "Moj profil" button (now in AuthButtons)

2. **app/my/page.tsx**
   - Changed redirect from `/login?redirect=/my` to `/sign-in?redirect=/my`

3. **lib/db/user-cars.ts** (from previous bugfix)
   - Improved error logging with detailed Supabase error info

## Key Implementation Details

### Next.js 15 Compatibility Fix
- **Problem:** `useSearchParams()` requires Suspense boundary
- **Solution:** Made `/sign-in` page a Server Component that awaits searchParams and passes redirect as prop to client component
- **Result:** No Suspense needed, cleaner code

### Authentication Flow
```
Sign In: /sign-in?redirect=/my → Server reads params → Passes to form → Redirects after login
Sign Up: /sign-up → Register → Success → Redirect to /sign-in
Logout: Click "Odjava" → Sign out → Redirect to /
Protected: /my (not auth) → Redirect to /sign-in?redirect=/my
```

### OLX-Style UI
- Teal primary: `bg-teal-600` (#002F34)
- Cyan accent: `bg-cyan-600` (#23E5DB)
- Rounded-xl inputs/buttons
- Bosanski jezik throughout

## Build Status
Waiting for final build confirmation...

## Testing Required
- [ ] Sign up flow
- [ ] Sign in flow
- [ ] Protected page redirect
- [ ] Logout
- [ ] Header auth state changes
