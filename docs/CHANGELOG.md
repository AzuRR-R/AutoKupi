# Changelog — AutoPlac / OLX2

Consolidated history of all implemented phases and features.
Detailed session notes are preserved in `docs/archive/`.

---

## [Current] — Production-Ready MVP

### Instagram Immediate Publish
- Replaced cron-queue approach with `publishInstagramNow()` — direct publish on user action
- Added `markStaleProcessingJobsFailed()` to clean up stuck jobs
- Cron route retained as fallback and for stale-job cleanup
- Stage logging: `started` → `image_downloaded` → `ig_uploaded` → `published`
- Archive: `docs/archive/TODO.md`

### Phone Verification
- OTP-based phone number verification at listing creation
- API routes: `/api/phone/send`, `/api/phone/verify`
- Modal flow integrated into post wizard (Step 1)
- Archive: `docs/archive/PHONE_VERIFICATION_COMPLETE.md`

### Public Post Ad Wizard
- Multi-step ad creation flow for public (non-admin) users: `/post`
- Steps: Basic Info → Description → Photos → Review
- Server-side auth guard via `app/post/layout.tsx`
- Phone verification modal integrated
- Archive: `docs/archive/PUBLIC_POST_AD_COMPLETE.md`, `docs/archive/PUBLIC_POST_AD_IMPLEMENTATION_SUMMARY.md`

### Public Auth (Sign-in / Sign-up)
- Public-facing sign-in (`/sign-in`) and sign-up (`/sign-up`) pages
- Redirect-after-login support (`?redirect=/post`)
- Archive: `docs/archive/PUBLIC_AUTH_FINAL_SUMMARY.md`, `docs/archive/PUBLIC_AUTH_IMPLEMENTATION_SUMMARY.md`

---

## Phase 4 — Facebook & Instagram Social Publishing

### Facebook Autopost
- Auto-posts car listings to Facebook Page on publish
- OLX-style Bosnian message format with car details and link
- Non-blocking: car publish succeeds even if Facebook API fails
- Feature flag: `FACEBOOK_AUTOPOST_ENABLED`
- Archive: `docs/archive/FACEBOOK_AUTOPOST_SETUP.md`

### Facebook Bug Fixes
- Idempotency fix: prevent duplicate posts on retry (`docs/archive/FACEBOOK_AUTOPOST_IDEMPOTENCY_COMPLETE.md`)
- Constraint fix: DB unique constraint for publish logs (`docs/archive/FACEBOOK_AUTOPOST_CONSTRAINT_FIX.md`)
- Timing fix: post scheduling race condition (`docs/archive/FACEBOOK_AUTOPOST_TIMING_FIX.md`)
- Service role fix: RLS bypass for server-side operations (`docs/archive/FACEBOOK_RETRY_SERVICE_ROLE_FIX.md`)
- URL fix: correct public URL construction (`docs/archive/FACEBOOK_URL_FIX.md`)
- Photo post: cover image included in Facebook post (`docs/archive/FACEBOOK_PHOTO_POST_COMPLETE.md`)

### Instagram OAuth Integration
- Meta OAuth flow: connect Instagram Business account
- Routes: `/api/meta/instagram/connect`, `/api/meta/instagram/callback`
- Admin integration page: `/admin/integrations/instagram`
- DB: `db/migrations/006_instagram_integration.sql`
- DB: `db/migrations/008_instagram_log_stages.sql`

### Facebook OAuth Integration
- Meta OAuth flow: connect Facebook Page
- Routes: `/api/meta/facebook/connect`, `/api/meta/facebook/callback`
- Debug endpoint: `/api/admin/facebook/debug`
- DB: `db/migrations/007_facebook_integration.sql`

---

## Phase 3 — Video Generation

### FFmpeg Video Generation
- Auto-generates vertical 1080×1920 video Reels from car images
- Text overlays: make, model, price, city
- xfade transitions between images
- Uploads generated video to `car-videos` Supabase bucket
- Archive: `docs/archive/PHASE_3_VIDEO_GENERATION.md`

### Video Storage
- `car-videos` Supabase bucket (public)
- Storage policies: public read, authenticated write/delete
- See: `docs/VIDEO_STORAGE_SETUP.md`

### Video Bug Fixes
- Path fix: correct storage path construction (`docs/archive/VIDEO_PATH_FIX.md`)
- Display fix: video component rendering (`docs/archive/VIDEO_DISPLAY_FIX.md`)
- Public URL fix: signed vs public URL resolution (`docs/archive/VIDEO_PUBLIC_URL_FIX.md`)

### FFmpeg Configuration
- `FFMPEG_PATH` env var for non-standard binary locations
- Improved error messages showing actual FFmpeg stderr
- Archive: `docs/archive/FFMPEG_CONFIG.md`

---

## Phase 2 — Car CRUD & Marketplace

### Car Listings (CRUD)
- Admin: create, edit, delete car listings
- Fields: make, model, year, price, mileage, city, description, fuel type, transmission
- Slug generation for public URLs
- DB: `db/migrations/001_initial_schema.sql`, `db/migrations/002_add_user_id_to_cars.sql`
- Archive: `docs/archive/PHASE_2_COMPLETE.md`, `docs/archive/PHASE_2_SUMMARY.md`

### Image Upload
- Multi-image upload with drag-and-drop ordering
- Stored in `car-images` Supabase bucket (public)
- Thumbnail previews in admin
- See: `docs/SUPABASE_STORAGE_SETUP.md`

### Public Marketplace
- Browse listings at `/` with OLX-style card grid
- Car detail page at `/cars/[slug]` with image gallery + lightbox
- Search bar, category filters, active filter chips
- Sort by price (asc/desc) and date
- Archive: `docs/archive/MARKETPLACE_REDESIGN_COMPLETE.md`, `docs/archive/SEARCH_FILTERS_IMPLEMENTATION.md`

### OLX UI Redesign
- Complete OLX-style visual redesign of marketplace
- Listing card with image carousel, price badge, location
- Filters sidebar (desktop) + mobile drawer
- Header with auth state-aware "Post Ad" button
- Archive: `docs/archive/OLX_UI_REDESIGN_PLAN.md`, `docs/archive/OLX_UI_REDESIGN_PHASE_2_COMPLETE.md`, `docs/archive/OLX_UI_POLISH_COMPLETE.md`

### My Listings Page
- Authenticated users can view their own listings at `/my`
- Status management, edit/delete actions
- Archive: `docs/archive/MY_PAGE_BUGFIX_SUMMARY.md`

### Messaging System
- Real-time chat between buyers and sellers
- Conversation list at `/messages`
- Chat view at `/messages/[conversationId]`
- Global toast notifications for new messages
- User presence tracking
- DB: `db/migrations/004_chat.sql`, `db/migrations/005_user_presence.sql`

### Image Gallery & Lightbox
- Public image gallery with lightbox on car detail page
- Keyboard navigation, swipe support
- Archive: `docs/archive/IMAGE_GALLERY_FIX.md`, `docs/archive/PUBLIC_GALLERY_LIGHTBOX.md`

### Car Detail Page
- Full car detail with all specs, image gallery, contact button
- Archive: `docs/archive/CAR_DETAIL_PAGE_STATUS.md`

---

## Phase 1 — Foundation

### Project Setup
- Next.js 15 (App Router), TypeScript, TailwindCSS
- Supabase (Postgres, Auth, Storage)
- Admin-first architecture with protected `/admin` routes
- Archive: `docs/archive/PHASE_1_COMPLETE.md`, `docs/archive/PHASE_1_SUMMARY.md`

### Authentication
- Email/password login via Supabase Auth
- Password reset flow (email link)
- First-time admin setup page (`/setup?key=SECRET`)
- Protected routes via Next.js middleware
- Archive: `docs/archive/AUTH_IMPLEMENTATION_SUMMARY.md`
- See canonical doc: `docs/AUTHENTICATION_GUIDE.md`

### UI Components
- Design system: `Button`, `Badge`, `Card`, `Alert` components
- Consistent variants, sizes, loading states
- Archive: `docs/archive/UI_POLISH_SUMMARY.md`

### Admin Dashboard
- Stats cards (total cars, published, with video)
- Searchable/filterable/sortable cars table
- Quick actions per row

### Environment & Config
- `lib/config.ts` — validated env var loading with startup error messages
- `.env.local` validation on server start
- Archive: `docs/archive/ENV_CONFIG_IMPROVEMENTS.md`
- See canonical doc: `docs/ENV_SETUP_GUIDE.md`

---

## Infrastructure & Maintenance

### Next.js 15 Upgrade
- Upgraded from Next.js 14 to 15
- Fixed async params/searchParams breaking changes
- Fixed `cookies()` / `headers()` async API changes
- Archive: `docs/archive/NEXT15_UPGRADE.md`, `docs/archive/NEXT15_COMPATIBILITY_FIXES.md`, `docs/archive/NEXT15_FINAL_FIX.md`

### npm Audit Fix
- Resolved security vulnerabilities in dependencies
- Archive: `docs/archive/NPM_AUDIT_FIX.md`

### TypeScript Fixes
- Resolved type errors across the codebase
- Archive: `docs/archive/TYPESCRIPT_FIXES.md`

### Runtime Error Fixes
- Miscellaneous runtime error fixes
- Archive: `docs/archive/RUNTIME_ERROR_FIX.md`

---

*For open/future items, see [`docs/TODO.md`](TODO.md).*
*For setup instructions, see [`docs/SETUP.md`](SETUP.md).*
*For operations guide, see [`docs/OPERATIONS.md`](OPERATIONS.md).*
