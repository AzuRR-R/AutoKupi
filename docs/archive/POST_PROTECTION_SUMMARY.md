ARCHIVED: kept for reference; canonical doc is docs/CHANGELOG.md.

---

# /post Route Protection - Implementation Summary

## Changes Made

### 1. Created `app/post/layout.tsx` (NEW FILE)
**Purpose:** Server-side authentication guard for `/post` route

**Implementation:**
```typescript
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export default async function PostLayout({ children }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/sign-in?redirect=/post');
  }

  return <>{children}</>;
}
```

**How it works:**
- Layout wraps all `/post/*` routes
- Runs on server before page renders
- Checks authentication via Supabase server client
- If no user → redirects to `/sign-in?redirect=/post`
- If authenticated → renders children (post wizard)

### 2. Modified `components/marketplace/header.tsx`
**Purpose:** Dynamic "Postavi oglas" button href based on auth state

**Changes:**
- Added `useState` and `useEffect` to track auth state
- Added Supabase client auth listener
- Button href changes dynamically:
  - **Logged out:** `/sign-in?redirect=/post`
  - **Logged in:** `/post`
- Button hidden during loading to prevent flash

**Code:**
```typescript
const [isAuthenticated, setIsAuthenticated] = useState(false);
const [loading, setLoading] = useState(true);

useEffect(() => {
  const supabase = createClient();
  
  supabase.auth.getUser().then(({ data: { user } }) => {
    setIsAuthenticated(!!user);
    setLoading(false);
  });

  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    setIsAuthenticated(!!session?.user);
  });

  return () => subscription.unsubscribe();
}, []);

const postAdHref = isAuthenticated ? '/post' : '/sign-in?redirect=/post';
```

## Authentication Flow

### Scenario 1: Logged Out User Clicks "Postavi oglas"
1. User clicks button in header
2. Redirects to `/sign-in?redirect=/post`
3. User signs in
4. After successful login, redirects to `/post`
5. `/post` layout checks auth → user is authenticated → shows wizard

### Scenario 2: Logged Out User Visits `/post` Directly
1. User navigates to `/post`
2. Layout runs server-side auth check
3. No user found → `redirect('/sign-in?redirect=/post')`
4. User signs in
5. Redirects back to `/post`
6. Layout checks auth again → user authenticated → shows wizard

### Scenario 3: Logged In User
1. User clicks "Postavi oglas" → goes to `/post`
2. Layout checks auth → user authenticated → shows wizard immediately

## Files Changed

| File | Type | Description |
|------|------|-------------|
| `app/post/layout.tsx` | NEW | Server-side auth guard |
| `components/marketplace/header.tsx` | MODIFIED | Dynamic button href |

## Technical Details

- **No new dependencies** added
- **No schema changes** required
- **No breaking changes** to existing functionality
- **Next.js 15 compatible** (uses server-side redirect)
- **Real-time auth updates** via Supabase listener
- **Consistent UX** with existing `/my` protection pattern

## Testing Checklist

- [ ] Logged out user clicks "Postavi oglas" → redirects to sign-in
- [ ] After sign-in, user redirects back to `/post`
- [ ] Logged out user visits `/post` directly → redirects to sign-in
- [ ] Logged in user clicks "Postavi oglas" → goes to `/post` directly
- [ ] Logged in user can complete post wizard
- [ ] Auth state updates in real-time (login/logout)
- [ ] Build passes: `npm run build`
