# TODO — AutoPlac / OLX2

> Archived original: `docs/archive/TODO.md` (Instagram immediate publish task — **COMPLETE ✓**)

---

## Current Status

All previously tracked implementation tasks are **complete**. The project has shipped:

- ✅ Phase 1: Auth, admin dashboard, Supabase setup
- ✅ Phase 2: Car CRUD, image uploads, public marketplace
- ✅ Phase 3: Video generation (FFmpeg), Supabase video storage
- ✅ Phase 4: Facebook autopost, Instagram OAuth + publish
- ✅ Public post wizard (`/post` — multi-step ad creation for public users)
- ✅ Phone verification (OTP via SMS)
- ✅ Messaging system (real-time chat between buyer/seller)
- ✅ Search & filters (make, model, city, price, mileage)
- ✅ Next.js 15 upgrade
- ✅ OLX-style UI redesign

---

## Open / Future Items

### High Priority
- [ ] Facebook token auto-refresh (tokens expire after 60 days — currently manual)
- [ ] Instagram token refresh flow (Meta long-lived token management)
- [ ] Rate limiting on `/api/phone/send` (prevent SMS abuse)

### Medium Priority
- [ ] Admin role-based access control (currently all authenticated users are admins)
- [ ] Facebook post with cover photo (currently text-only post)
- [ ] Scheduled social posts (post at optimal time, not immediately)
- [ ] Email confirmation for new sign-ups (currently disabled for MVP)
- [ ] Custom SMTP for production email (currently using Supabase default)

### Low Priority / Future Enhancements
- [ ] Two-factor authentication (2FA)
- [ ] Social login (Google, Apple)
- [ ] Analytics / view counts per listing
- [ ] Saved searches / email alerts
- [ ] Promoted listings
- [ ] Video thumbnail customization
- [ ] Bulk import from CSV
- [ ] Instagram Stories in addition to Reels

### Infrastructure
- [ ] Set up production environment (Vercel recommended)
- [ ] Configure custom domain
- [ ] Set up uptime monitoring (UptimeRobot / BetterStack on `/api/health`)
- [ ] Database backups (enable in Supabase dashboard)
- [ ] Enable email confirmations in production
- [ ] Rotate `service_role` key after any exposure
- [ ] Remove `SETUP_SECRET` from production env

---

## Completed Items (for reference)

See [`docs/CHANGELOG.md`](CHANGELOG.md) for full history of completed features.
