ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Public "Post Ad" Wizard - Implementation Plan

## Overview
Add a public-facing car listing creation wizard for authenticated users, transforming AutoPost into a true marketplace where anyone can post listings.

## Routes to Create

1. **`/post`** - Multi-step wizard (4 steps)
2. **`/my`** - User's listings dashboard
3. **`/post/success`** - Success confirmation page

## Database Considerations

### Existing Schema
```sql
cars table has:
- id, created_at, updated_at
- title, make, model, year, mileage, price, currency
- description, contact_name, contact_phone, city
- status, public_slug, cover_image_url, video_url
- ig_media_id, fb_post_id
```

### Missing: user_id column
**Solution:** Add `user_id` column to track ownership
- For MVP, we'll add this via migration
- Admin-created cars can have NULL user_id
- User-created cars will have user_id set

## Implementation Steps

### Phase 1: Database Migration
- Add `user_id` column to cars table
- Add index on user_id for performance
- Update RLS policies if needed

### Phase 2: Core Components
- Stepper component (Step 1/4, 2/4, etc.)
- Wizard layout wrapper
- Live preview card component

### Phase 3: Wizard Steps
- Step 1: Basic Info form
- Step 2: Description form
- Step 3: Photos uploader
- Step 4: Review & Publish

### Phase 4: Actions & Logic
- Create car action (with user_id)
- Update car action (ownership check)
- Delete car action (ownership check)
- Get user's cars query

### Phase 5: Pages
- `/post` - Wizard page
- `/my` - My listings page
- `/post/success` - Success page

### Phase 6: Security
- Auth middleware for /post and /my
- Ownership validation in actions
- Server-side checks

## File Structure

```
New Files (~15):
├── db/migrations/
│   └── 002_add_user_id_to_cars.sql
├── lib/db/
│   └── user-cars.ts (get user's cars, ownership checks)
├── components/post/
│   ├── stepper.tsx
│   ├── wizard-layout.tsx
│   ├── step1-basic-info.tsx
│   ├── step2-description.tsx
│   ├── step3-photos.tsx
│   ├── step4-review.tsx
│   └── live-preview-card.tsx
├── components/my/
│   ├── my-listings-table.tsx
│   └── listing-actions.tsx
├── app/post/
│   ├── page.tsx
│   └── success/page.tsx
├── app/my/
│   └── page.tsx
└── app/actions/
    └── user-cars.ts (create/update/delete for users)

Modified Files (~3):
├── app/actions/cars.ts (add ownership checks)
├── middleware.ts (protect /post and /my)
└── lib/db/cars.ts (add getUserCars function)
```

## Key Features

### Wizard Flow
1. **Step 1:** Make, Model, Year, Price, City, Mileage, Title
2. **Step 2:** Description (textarea with counter)
3. **Step 3:** Upload photos (1-8 images)
4. **Step 4:** Review preview + Publish

### My Listings Page
- Table/grid of user's cars
- Quick actions: View, Edit, Delete, Generate Video
- Filter by status
- Search own listings

### Security
- Must be logged in to access /post and /my
- Can only edit/delete own listings
- Server-side ownership validation
- Admin can still access /admin routes

## Design Principles
- OLX-style modern UI
- Mobile-first responsive
- Clear progress indication
- Helpful validation messages
- Auto-save draft (optional for MVP)

## Next Steps
1. Create database migration
2. Build stepper and wizard components
3. Implement each step
4. Create actions with ownership checks
5. Build pages
6. Test end-to-end flow
