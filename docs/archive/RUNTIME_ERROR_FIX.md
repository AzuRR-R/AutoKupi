ARCHIVED: kept for reference; canonical doc is docs/OPERATIONS.md.

---

# Runtime Error Fix: Event Handlers in Server Components

## Error Description
```
Error: Event handlers cannot be passed to Client Component props.
<button ... onClick=...>
```

This error occurred in `/admin/cars/[id]` page when trying to use an `onClick` handler in a Server Component.

## Root Cause

In Next.js App Router, **Server Components cannot use event handlers** like `onClick`, `onChange`, etc. These are client-side interactions that require JavaScript to run in the browser.

The problematic code was in `app/admin/cars/[id]/page.tsx`:

```tsx
// ❌ WRONG: onClick in Server Component
<form action={async () => {
  'use server';
  await deleteCarAction(car.id);
  redirect('/admin');
}}>
  <button
    type="submit"
    onClick={(e) => {  // ❌ This causes the error
      if (!confirm('Are you sure...')) {
        e.preventDefault();
      }
    }}
  >
    Delete Car
  </button>
</form>
```

## Solution

Extract the interactive button into a separate **Client Component** with `'use client'` directive.

### Files Changed

#### 1. Created: `components/cars/delete-car-button.tsx` (NEW FILE)

```tsx
'use client';

import { useTransition } from 'react';
import { deleteCarAction } from '@/app/actions/cars';
import { useRouter } from 'next/navigation';

type DeleteCarButtonProps = {
  carId: string;
};

export function DeleteCarButton({ carId }: DeleteCarButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm('Are you sure you want to delete this car? This action cannot be undone.')) {
      return;
    }

    startTransition(async () => {
      const result = await deleteCarAction(carId);
      if (result.success) {
        router.push('/admin');
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="block w-full px-4 py-2 bg-red-600 text-white text-center rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isPending ? 'Deleting...' : 'Delete Car'}
    </button>
  );
}
```

**Key Features:**
- ✅ `'use client'` directive at the top
- ✅ Uses `useTransition` for pending state
- ✅ Calls server action via `deleteCarAction`
- ✅ Shows loading state ("Deleting...")
- ✅ Navigates to `/admin` on success

#### 2. Modified: `app/admin/cars/[id]/page.tsx`

**Changes:**
1. Removed `redirect` import (no longer needed)
2. Removed `deleteCarAction` import (moved to client component)
3. Added `DeleteCarButton` import
4. Replaced form with delete button with simple component usage

```tsx
// Before
import { notFound, redirect } from 'next/navigation';
import { deleteCarAction } from '@/app/actions/cars';

// After
import { notFound } from 'next/navigation';
import { DeleteCarButton } from '@/components/cars/delete-car-button';
```

```tsx
// Before (lines 147-163)
<form action={async () => {
  'use server';
  await deleteCarAction(car.id);
  redirect('/admin');
}}>
  <button
    type="submit"
    onClick={(e) => {
      if (!confirm('...')) {
        e.preventDefault();
      }
    }}
  >
    Delete Car
  </button>
</form>

// After (line 144)
<DeleteCarButton carId={car.id} />
```

## Why This Works

### Server Components (Default in App Router)
- Run on the server
- Can directly access databases
- Cannot use browser APIs or event handlers
- Cannot use React hooks like `useState`, `useEffect`

### Client Components (`'use client'`)
- Run in the browser
- Can use event handlers (`onClick`, `onChange`, etc.)
- Can use React hooks
- Can call server actions

### Best Practice Pattern

```
Server Component (Page)
    ↓ passes data as props
Client Component (Interactive UI)
    ↓ calls
Server Action (Database operations)
```

## Verification

All three admin car pages now work without errors:

1. ✅ `/admin/cars/new` - Uses `CarForm` (already client component)
2. ✅ `/admin/cars/[id]` - Uses `DeleteCarButton` (new client component)
3. ✅ `/admin/cars/[id]/edit` - Uses `CarForm` (already client component)

## Other Components Already Correct

These components were already properly marked as client components:

- ✅ `components/cars/car-form.tsx` - Has `'use client'`
- ✅ `components/cars/image-uploader.tsx` - Has `'use client'`
- ✅ All auth components - Have `'use client'`

## Testing

To verify the fix:

1. Navigate to `/admin/cars/[id]` (any car detail page)
2. Click "Delete Car" button
3. Confirm deletion
4. Should redirect to `/admin` without errors

## Summary

**Problem:** Event handler (`onClick`) used in Server Component  
**Solution:** Extract to Client Component with `'use client'`  
**Files Changed:** 2 files (1 new, 1 modified)  
**Result:** All admin car pages render without runtime errors

## Next.js App Router Rules

Remember these rules:

1. **Server Components (default):**
   - ❌ No event handlers
   - ❌ No browser APIs
   - ❌ No React hooks
   - ✅ Direct database access
   - ✅ Async/await
   - ✅ Server actions

2. **Client Components (`'use client'`):**
   - ✅ Event handlers
   - ✅ Browser APIs
   - ✅ React hooks
   - ✅ Can call server actions
   - ❌ Cannot directly access database

3. **Server Actions:**
   - ✅ Can be called from client components
   - ✅ Run on server
   - ✅ Direct database access
   - ✅ Marked with `'use server'`
