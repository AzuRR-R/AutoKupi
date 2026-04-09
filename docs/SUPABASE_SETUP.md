# Supabase Setup Guide

This guide will walk you through setting up Supabase for the AutoPost MVP application.

## Step 1: Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up or log in
3. Click "New Project"
4. Fill in:
   - **Project Name**: `autopost-mvp` (or your preferred name)
   - **Database Password**: Choose a strong password (save this!)
   - **Region**: Choose closest to your users
   - **Pricing Plan**: Free tier is sufficient for MVP
5. Click "Create new project"
6. Wait 2-3 minutes for project to be provisioned

## Step 2: Get Your API Credentials

1. In your Supabase project dashboard, go to **Settings** → **API**
2. Copy the following values:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: Long string starting with `eyJ...`
   - **service_role key**: Long string starting with `eyJ...` (keep this secret!)

3. Add these to your `.env.local` file:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

## Step 3: Run Database Migrations

1. In Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Copy the entire contents of `db/migrations/001_initial_schema.sql`
4. Paste into the SQL editor
5. Click "Run" or press `Cmd/Ctrl + Enter`
6. Verify success: You should see "Success. No rows returned"

### Verify Tables Created

Go to **Table Editor** in the sidebar. You should see:
- ✅ `cars`
- ✅ `car_images`
- ✅ `publish_logs`

## Step 4: Setup Storage Buckets

### Create car-images Bucket

1. Go to **Storage** in the sidebar
2. Click "New bucket"
3. Fill in:
   - **Name**: `car-images`
   - **Public bucket**: ✅ Check this (images need to be publicly accessible)
4. Click "Create bucket"

### Create car-videos Bucket

1. Click "New bucket" again
2. Fill in:
   - **Name**: `car-videos`
   - **Public bucket**: ✅ Check this (videos need to be publicly accessible for Meta API)
3. Click "Create bucket"

### Configure Storage Policies

For each bucket, we need to set up policies:

#### car-images Policies

1. Click on `car-images` bucket
2. Go to "Policies" tab
3. Click "New Policy"
4. Select "For full customization"
5. Create these policies:

**Policy 1: Public Read Access**
```sql
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
USING (bucket_id = 'car-images');
```

**Policy 2: Authenticated Upload**
```sql
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'car-images' 
  AND auth.role() = 'authenticated'
);
```

**Policy 3: Authenticated Delete**
```sql
CREATE POLICY "Authenticated users can delete"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'car-images' 
  AND auth.role() = 'authenticated'
);
```

#### car-videos Policies

Repeat the same process for `car-videos` bucket with these policies:

```sql
CREATE POLICY "Public read access"
ON storage.objects FOR SELECT
USING (bucket_id = 'car-videos');

CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'car-videos' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can delete"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'car-videos' 
  AND auth.role() = 'authenticated'
);
```

## Step 5: Configure Authentication

### Enable Email Auth

1. Go to **Authentication** → **Providers**
2. Ensure **Email** is enabled (it should be by default)
3. Configure email settings:
   - **Enable email confirmations**: ❌ Disable for MVP (enable in production)
   - **Secure email change**: ✅ Enable
   - **Secure password change**: ✅ Enable

### Configure Auth Redirect URLs

1. Go to **Authentication** → **URL Configuration**
2. Add these URLs:
   - **Site URL**: `http://localhost:3000` (for development)
   - **Redirect URLs**: 
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/admin`

For production, add your production URLs:
   - `https://yourdomain.com`
   - `https://yourdomain.com/auth/callback`
   - `https://yourdomain.com/admin`

## Step 6: Create Admin User

### Option 1: Via Supabase Dashboard

1. Go to **Authentication** → **Users**
2. Click "Add user"
3. Select "Create new user"
4. Fill in:
   - **Email**: Your admin email
   - **Password**: Choose a strong password
   - **Auto Confirm User**: ✅ Check this
5. Click "Create user"

### Option 2: Via SQL

Run this in SQL Editor:

```sql
-- Create admin user
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  confirmation_token
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@example.com', -- Change this
  crypt('your-password-here', gen_salt('bf')), -- Change this
  NOW(),
  NOW(),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{}',
  FALSE,
  ''
);
```

## Step 7: Test Database Connection

Create a test file to verify connection:

```typescript
// test-db.ts
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function testConnection() {
  const { data, error } = await supabase
    .from('cars')
    .select('count');
  
  if (error) {
    console.error('❌ Connection failed:', error);
  } else {
    console.log('✅ Connection successful!');
  }
}

testConnection();
```

Run: `npx tsx test-db.ts`

## Step 8: Verify RLS Policies

Test that Row Level Security is working:

1. Go to **SQL Editor**
2. Run this query:

```sql
-- Should return 0 (no published cars yet)
SELECT COUNT(*) FROM cars WHERE status = 'published';

-- Should work (you're authenticated in dashboard)
SELECT COUNT(*) FROM cars;
```

## Troubleshooting

### "relation does not exist" Error
- Make sure you ran the migration SQL
- Check that tables appear in Table Editor
- Try refreshing the Supabase dashboard

### Authentication Not Working
- Verify API keys in `.env.local`
- Check redirect URLs are configured
- Ensure email confirmation is disabled for testing
- Check browser console for errors

### Storage Upload Fails
- Verify buckets are created and public
- Check storage policies are set correctly
- Ensure file size is under limit (50MB default)

### RLS Policy Issues
- Verify you're authenticated when testing
- Check policy SQL syntax
- Use service_role key to bypass RLS for testing

## Next Steps

After completing this setup:
1. ✅ Test login at `http://localhost:3000/login`
2. ✅ Verify you can access `/admin` after login
3. ✅ Continue to Phase 2: Car CRUD implementation

## Production Checklist

Before deploying to production:
- [ ] Enable email confirmations
- [ ] Add production URLs to redirect list
- [ ] Rotate service_role key if exposed
- [ ] Set up database backups
- [ ] Configure custom SMTP for emails
- [ ] Enable 2FA for Supabase account
- [ ] Review and tighten RLS policies
- [ ] Set up monitoring and alerts
