# Authentication Guide

Complete guide for setting up and using authentication in AutoPost MVP.

---

## Overview

AutoPost MVP uses Supabase Auth with email/password authentication. The system includes:

- ✅ Admin login with email/password
- ✅ Password reset flow
- ✅ First-time admin setup
- ✅ Protected admin routes
- ✅ Session management

---

## Features

### 1. Login (`/login`)
- Email and password authentication
- User-friendly error messages
- Automatic redirect to admin dashboard
- "Forgot Password?" link

### 2. Password Reset (`/forgot-password`)
- Request password reset email
- Email sent with reset link
- Confirmation message

### 3. Reset Password (`/reset-password`)
- Accessed via email link
- Set new password
- Password confirmation
- Minimum 8 characters
- Auto-redirect to login

### 4. First-Time Setup (`/setup`)
- Only accessible when no users exist
- Create first admin account
- Auto-login after creation
- Disabled after first user created

### 5. Protected Routes
- `/admin/*` routes require authentication
- Automatic redirect to login if not authenticated
- Session refresh on each request

---

## Setup Instructions

### 1. Configure Supabase Email Settings

#### A. Email Templates
1. Go to Supabase Dashboard → **Authentication** → **Email Templates**
2. Configure these templates:

**Reset Password:**
```
Subject: Reset Your Password - AutoPost MVP

Hi there,

Click the link below to reset your password:

{{ .ConfirmationURL }}

If you didn't request this, you can safely ignore this email.

Thanks,
AutoPost Team
```

**Confirm Signup:**
```
Subject: Confirm Your Email - AutoPost MVP

Hi there,

Click the link below to confirm your email:

{{ .ConfirmationURL }}

Thanks,
AutoPost Team
```

#### B. Redirect URLs
1. Go to **Authentication** → **URL Configuration**
2. Add these Site URLs:
   - Development: `http://localhost:3000`
   - Production: `https://yourdomain.com`

3. Add these Redirect URLs:
   - `http://localhost:3000/reset-password`
   - `http://localhost:3000/login`
   - `https://yourdomain.com/reset-password` (production)
   - `https://yourdomain.com/login` (production)

#### C. Email Provider (Optional - Production)
For production, configure SMTP:
1. Go to **Project Settings** → **Auth** → **SMTP Settings**
2. Choose provider (SendGrid, Mailgun, AWS SES, etc.)
3. Enter credentials

For development, Supabase's built-in email works fine.

### 2. Create First Admin User

#### Option A: Via Setup Page (Recommended)
1. Start the app: `npm run dev`
2. Visit: `http://localhost:3000/setup`
3. Enter admin email and password
4. Click "Create Admin Account"
5. You'll be auto-logged in

#### Option B: Via Supabase Dashboard
1. Go to **Authentication** → **Users**
2. Click "Add User"
3. Enter email and password
4. Click "Create User"
5. User can now login at `/login`

#### Option C: Via Environment Variable (Not Recommended)
Set in `.env.local`:
```
ADMIN_EMAIL=admin@example.com
```
Then manually create user in Supabase dashboard.

---

## User Flows

### Login Flow
```
1. User visits /login
2. Enters email and password
3. Supabase validates credentials
4. If valid: redirect to /admin
5. If invalid: show error message
```

### Password Reset Flow
```
1. User clicks "Forgot Password?" on login page
2. Redirected to /forgot-password
3. Enters email address
4. Supabase sends reset email
5. User clicks link in email
6. Redirected to /reset-password with token
7. Enters new password
8. Password updated
9. Redirected to /login
```

### First-Time Setup Flow
```
1. No users exist in database
2. User visits /setup
3. Creates admin account
4. Auto-logged in
5. Redirected to /admin
6. /setup now redirects to /admin (disabled)
```

---

## Error Messages

The system provides user-friendly error messages:

| Error | User Message |
|-------|-------------|
| Invalid credentials | "Invalid email or password. Please check your credentials and try again." |
| Email not confirmed | "Please confirm your email address before signing in." |
| User not found | "No account found with this email address." |
| Passwords don't match | "Passwords do not match" |
| Password too short | "Password must be at least 8 characters long" |
| Invalid reset link | "This password reset link is invalid or has expired." |

---

## Security Features

### 1. Password Requirements
- Minimum 8 characters
- Enforced on both client and server
- Confirmation required on reset

### 2. Session Management
- Automatic session refresh
- Secure cookie storage
- Server-side validation

### 3. Protected Routes
- Middleware checks authentication
- Redirects to login if not authenticated
- Preserves intended destination

### 4. CSRF Protection
- Built into Supabase Auth
- Secure cookie handling

---

## Testing Authentication

### Test Login
```bash
# 1. Create test user in Supabase dashboard
# 2. Visit http://localhost:3000/login
# 3. Enter credentials
# 4. Should redirect to /admin
```

### Test Password Reset
```bash
# 1. Visit http://localhost:3000/forgot-password
# 2. Enter email
# 3. Check email for reset link
# 4. Click link
# 5. Enter new password
# 6. Should redirect to /login
```

### Test Protected Routes
```bash
# 1. Logout (if logged in)
# 2. Visit http://localhost:3000/admin
# 3. Should redirect to /login
# 4. Login
# 5. Should redirect back to /admin
```

### Test First-Time Setup
```bash
# 1. Delete all users from Supabase dashboard
# 2. Visit http://localhost:3000/setup
# 3. Create admin account
# 4. Should auto-login and redirect to /admin
# 5. Visit /setup again
# 6. Should redirect to /admin (disabled)
```

---

## Troubleshooting

### "Invalid login credentials"
- Check email is correct
- Check password is correct
- Verify user exists in Supabase dashboard
- Check user is not disabled

### Password reset email not received
- Check spam folder
- Verify email in Supabase dashboard
- Check SMTP settings (production)
- Check email templates are configured

### Setup page redirects to login
- Users already exist in database
- Use Supabase dashboard to create users
- Or delete existing users to re-enable setup

### Session expires immediately
- Check Supabase project is active
- Verify environment variables
- Check browser cookies are enabled
- Clear browser cache and cookies

### Can't access admin routes
- Verify you're logged in
- Check middleware is working
- Check Supabase connection
- Verify environment variables

---

## API Reference

### Login
```typescript
const { error } = await supabase.auth.signInWithPassword({
  email: 'admin@example.com',
  password: 'password123',
});
```

### Logout
```typescript
const { error } = await supabase.auth.signOut();
```

### Password Reset Request
```typescript
const { error } = await supabase.auth.resetPasswordForEmail(
  'admin@example.com',
  { redirectTo: 'http://localhost:3000/reset-password' }
);
```

### Update Password
```typescript
const { error } = await supabase.auth.updateUser({
  password: 'newpassword123',
});
```

### Get Current User
```typescript
const { data: { user } } = await supabase.auth.getUser();
```

---

## Best Practices

1. **Use Strong Passwords**: Enforce minimum 8 characters
2. **Enable Email Confirmation**: Verify email addresses
3. **Configure SMTP for Production**: Don't rely on Supabase emails
4. **Monitor Failed Logins**: Check for suspicious activity
5. **Regular Security Updates**: Keep Supabase client updated
6. **Use HTTPS in Production**: Always use secure connections
7. **Implement Rate Limiting**: Prevent brute force attacks (future)
8. **Log Authentication Events**: Track login/logout for audit

---

## Next Steps

After authentication is working:
1. Proceed to Phase 2: Car CRUD
2. Add role-based access control (if needed)
3. Implement 2FA (future enhancement)
4. Add social login (future enhancement)

---

## Support

For issues:
1. Check Supabase dashboard logs
2. Check browser console for errors
3. Verify environment variables
4. Review this guide
5. Check Supabase documentation
