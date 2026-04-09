ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# Public "Post Ad" Wizard - Testing Guide

## Pre-Testing Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Database Migration
In Supabase SQL Editor, run:
```sql
-- File: db/migrations/002_add_user_id_to_cars.sql
```

### 3. Start Development Server
```bash
npm run dev
```

### 4. Create Test User
- Navigate to `/setup` or `/login`
- Create a test user account
- Note: This is separate from admin account

## Critical Path Testing

### Test 1: Authentication Flow ✓
**Objective:** Verify auth protection and redirects

**Steps:**
1. Open browser in incognito/private mode
2. Navigate to `http://localhost:3000/post`
3. **Expected:** Redirected to `/login?redirect=/post`
4. Login with test user credentials
5. **Expected:** Redirected back to `/post`
6. Navigate to `http://localhost:3000/my`
7. **Expected:** Should load (user is authenticated)

**Success Criteria:**
- ✓ Unauthenticated users cannot access /post or /my
- ✓ After login, user is redirected to original destination
- ✓ Authenticated users can access both pages

---

### Test 2: Wizard Step 1 - Basic Info ✓
**Objective:** Verify form validation and live preview

**Steps:**
1. Navigate to `/post` (logged in)
2. **Expected:** See Step 1 form with live preview card
3. Try clicking "Next" without filling anything
4. **Expected:** Validation errors appear
5. Fill in the form:
   - Make: "BMW"
   - Model: "X5"
   - Year: "2020"
   - Price: "45000"
   - City: "Sarajevo"
   - Mileage: "50000"
   - Contact Name: "John Doe"
   - Contact Phone: "+387 61 123 456"
6. **Expected:** Live preview updates in real-time
7. **Expected:** Title auto-generates: "BMW X5 2020"
8. Click "Next"
9. **Expected:** Advance to Step 2

**Success Criteria:**
- ✓ Form validation works (required fields, year range, etc.)
- ✓ Live preview updates as you type
- ✓ Auto-generated title appears
- ✓ Can proceed to Step 2

---

### Test 3: Wizard Step 2 - Description ✓
**Objective:** Verify description input and character counter

**Steps:**
1. On Step 2, try clicking "Next" without description
2. **Expected:** Validation error (min 30 characters)
3. Type a short description (< 30 chars)
4. **Expected:** Character counter shows red, validation error
5. Type a proper description (30-2000 chars):
   ```
   Excellent condition BMW X5 from 2020. Full service history, 
   leather interior, panoramic sunroof, navigation system. 
   One owner, garage kept. Ready for immediate sale.
   ```
6. **Expected:** Character counter shows green
7. Click "Back"
8. **Expected:** Return to Step 1 with data preserved
9. Click "Next" twice to return to Step 2
10. **Expected:** Description still there
11. Click "Next"
12. **Expected:** Advance to Step 3

**Success Criteria:**
- ✓ Character counter works (30-2000)
- ✓ Validation prevents short descriptions
- ✓ Back button preserves data
- ✓ Can proceed to Step 3

---

### Test 4: Wizard Step 3 - Photos ✓
**Objective:** Verify image upload, validation, and management

**Steps:**
1. On Step 3, try clicking "Next" without images
2. **Expected:** Validation error (min 1 image required)
3. Try uploading a .txt file
4. **Expected:** Error: "Invalid file type"
5. Try uploading a 10MB image
6. **Expected:** Error: "File too large (max 5MB)"
7. Upload 3 valid images (JPG/PNG, < 5MB each):
   - Drag and drop OR click to browse
8. **Expected:** Images appear in preview grid
9. **Expected:** First image marked as "Cover"
10. Click "Set as Cover" on second image
11. **Expected:** Second image now marked as "Cover"
12. Click remove (X) on third image
13. **Expected:** Image removed from grid
14. Try uploading 7 more images (total would be 9)
15. **Expected:** Error: "Maximum 8 images allowed"
16. Click "Next"
17. **Expected:** Advance to Step 4

**Success Criteria:**
- ✓ File type validation works
- ✓ File size validation works (5MB limit)
- ✓ Max 8 images enforced
- ✓ Can set cover image
- ✓ Can remove images
- ✓ Preview shows all images
- ✓ Can proceed to Step 4

---

### Test 5: Wizard Step 4 - Review & Publish ✓
**Objective:** Verify preview and publishing

**Steps:**
1. On Step 4, review all information:
   - Car details (make, model, year, price, etc.)
   - Description
   - All uploaded images
   - Contact information
2. **Expected:** All data displays correctly
3. Click "Back" to Step 3
4. **Expected:** Can navigate back
5. Click "Next" to return to Step 4
6. Click "Publish Listing" button
7. **Expected:** Button shows loading state
8. **Expected:** Redirected to `/post/success?id=<car-id>`
9. **Expected:** Success page shows car title
10. Click "View Your Listing"
11. **Expected:** Opens public car page `/cars/<slug>`
12. **Expected:** Listing displays correctly

**Success Criteria:**
- ✓ All data previews correctly
- ✓ Can navigate back and forth
- ✓ Publish creates listing in database
- ✓ Redirects to success page
- ✓ Listing is immediately visible

---

### Test 6: My Listings Page ✓
**Objective:** Verify user can manage their listings

**Steps:**
1. Navigate to `/my`
2. **Expected:** See dashboard with stats
3. **Expected:** See newly created listing in table
4. Verify stats:
   - Total Listings: 1
   - Published: 1
   - With Video: 0
   - Draft: 0
5. Click "View" button
6. **Expected:** Opens public car page
7. Go back to `/my`
8. Click "Delete" button
9. **Expected:** Confirmation dialog appears
10. Click "Cancel"
11. **Expected:** Listing still there
12. Click "Delete" again, then "OK"
13. **Expected:** Listing removed from table
14. **Expected:** Stats updated (Total: 0)

**Success Criteria:**
- ✓ Dashboard shows correct stats
- ✓ User's listings appear in table
- ✓ View button works
- ✓ Delete requires confirmation
- ✓ Delete removes listing
- ✓ Stats update after delete

---

### Test 7: Homepage Integration ✓
**Objective:** Verify user listings appear on homepage

**Steps:**
1. Create a new listing via `/post` wizard
2. Complete all steps and publish
3. Navigate to homepage `/`
4. **Expected:** New listing appears in car grid
5. Verify listing shows:
   - Cover image
   - Title
   - Price
   - City
   - Year
6. Click on the listing card
7. **Expected:** Opens public detail page
8. **Expected:** All details display correctly

**Success Criteria:**
- ✓ User listings appear on homepage
- ✓ Listings are searchable
- ✓ Listings are filterable
- ✓ Public pages work for user listings

---

### Test 8: Admin Pages Still Work ✓
**Objective:** Verify admin functionality not broken

**Steps:**
1. Logout from user account
2. Login as admin (via `/login`)
3. Navigate to `/admin`
4. **Expected:** Admin dashboard loads
5. **Expected:** See both admin and user-created cars
6. Click "New Car" button
7. **Expected:** Admin car creation form loads
8. Create a car as admin (user_id will be NULL)
9. **Expected:** Car created successfully
10. Navigate to homepage
11. **Expected:** Both admin and user cars visible
12. Navigate to `/admin/cars/<admin-car-id>`
13. **Expected:** Can edit admin-created car
14. Try to access `/admin/cars/<user-car-id>`
15. **Expected:** Can view but ownership is different

**Success Criteria:**
- ✓ Admin can still create cars
- ✓ Admin can manage all cars
- ✓ Admin-created cars have user_id = NULL
- ✓ Both types of cars visible publicly
- ✓ No breaking changes to admin flow

---

### Test 9: Video Generation Still Works ✓
**Objective:** Verify video generation for both admin and user cars

**Steps:**
1. As admin, navigate to admin car detail page
2. Click "Generate Video" button
3. **Expected:** Video generates successfully
4. **Expected:** Video URL saved to database
5. **Expected:** Video displays in preview
6. Logout and login as regular user
7. Navigate to `/my`
8. Click on a user-created car
9. **Note:** Video generation for users not yet implemented
10. **Expected:** No video generation button (future feature)

**Success Criteria:**
- ✓ Admin can generate videos for admin cars
- ✓ Video generation works with RLS enabled
- ✓ Videos display correctly

---

### Test 10: Ownership Isolation ✓
**Objective:** Verify users can only manage their own cars

**Steps:**
1. Create User A account and create a listing
2. Note the car ID
3. Logout and create User B account
4. Navigate to `/my` as User B
5. **Expected:** User A's car NOT visible
6. Try to access `/my/<user-a-car-id>/edit` (future)
7. **Expected:** Permission denied or not found
8. Try to delete User A's car via API
9. **Expected:** RLS policy blocks the operation

**Success Criteria:**
- ✓ Users only see their own cars in /my
- ✓ Users cannot edit other users' cars
- ✓ Users cannot delete other users' cars
- ✓ RLS policies enforce ownership

---

## Edge Cases & Error Handling

### Test 11: Browser Navigation
- Use browser back/forward during wizard
- **Expected:** State preserved, no data loss

### Test 12: Mobile Responsive
- Test on mobile viewport (375px width)
- **Expected:** All pages responsive
- **Expected:** Wizard works on mobile
- **Expected:** Image upload works on mobile

### Test 13: Network Errors
- Disable network during publish
- **Expected:** Error message displayed
- **Expected:** Can retry

### Test 14: Large Images
- Upload 8 images at 4.9MB each
- **Expected:** All upload successfully
- **Expected:** No timeout errors

### Test 15: Special Characters
- Use special characters in description
- **Expected:** Properly escaped and displayed

---

## Performance Testing

### Test 16: Image Upload Speed
- Upload 8 images
- **Expected:** Complete within 30 seconds
- **Expected:** Progress indication

### Test 17: Video Generation
- Generate video with 8 images
- **Expected:** Complete within 2 minutes
- **Expected:** No memory issues

---

## Security Testing

### Test 18: SQL Injection
- Try SQL injection in form fields
- **Expected:** Zod validation blocks
- **Expected:** Supabase client sanitizes

### Test 19: XSS Attacks
- Try XSS in description field
- **Expected:** Properly escaped in display

### Test 20: CSRF Protection
- Try CSRF attack on server actions
- **Expected:** Next.js CSRF protection works

---

## Regression Testing

### Test 21: Existing Features
- Search still works
- Filters still work
- Admin dashboard still works
- Public car pages still work
- Video generation still works

---

## Test Results Summary

| Test # | Test Name | Status | Notes |
|--------|-----------|--------|-------|
| 1 | Authentication Flow | ⏳ Pending | |
| 2 | Wizard Step 1 | ⏳ Pending | |
| 3 | Wizard Step 2 | ⏳ Pending | |
| 4 | Wizard Step 3 | ⏳ Pending | |
| 5 | Wizard Step 4 | ⏳ Pending | |
| 6 | My Listings | ⏳ Pending | |
| 7 | Homepage Integration | ⏳ Pending | |
| 8 | Admin Pages | ⏳ Pending | |
| 9 | Video Generation | ⏳ Pending | |
| 10 | Ownership Isolation | ⏳ Pending | |

---

## Known Issues to Fix

1. **TypeScript Errors:** Run `npm install` to install lucide-react
2. **Edit Functionality:** Not yet implemented (future)
3. **User Video Generation:** Not yet implemented (future)

---

## Post-Testing Checklist

- [ ] All critical path tests pass
- [ ] No console errors
- [ ] No TypeScript errors
- [ ] Database migration applied
- [ ] RLS policies working
- [ ] Admin functionality preserved
- [ ] User experience smooth
- [ ] Mobile responsive
- [ ] Performance acceptable
- [ ] Security validated

---

## Next Steps After Testing

1. Fix any bugs found during testing
2. Implement edit functionality (`/my/[id]/edit`)
3. Add video generation for user listings
4. Add draft auto-save
5. Add AI description generator
6. Performance optimizations
7. Additional UI polish
