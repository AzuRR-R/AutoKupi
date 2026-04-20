# Auth header fix TODO

- [ ] Update `lib/db/header-profile.ts` to include `initialIsAuthenticated` and `initialUserId`.
- [ ] Update `components/marketplace/header.tsx`:
  - [ ] Add new props `initialIsAuthenticated` and `initialUserId`.
  - [ ] Initialize auth state from server props.
  - [ ] Remove initial `supabase.auth.getSession()` bootstrap usage.
  - [ ] Keep `onAuthStateChange` for runtime transitions.
- [ ] Update all pages rendering `MarketplaceHeader` to pass new auth props along with avatar props:
  - [ ] `app/page.tsx`
  - [ ] `app/messages/page.tsx`
  - [ ] `app/messages/[conversationId]/page.tsx`
  - [ ] `app/sign-in/page.tsx`
  - [ ] `app/sign-up/page.tsx`
  - [ ] `app/u/[id]/page.tsx`
  - [ ] `app/cars/[slug]/page.tsx`
  - [ ] `app/my/favorites/page.tsx`
- [ ] Run `npx tsc --noEmit`.
- [ ] Report TypeScript result.
