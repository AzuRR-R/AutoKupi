ARCHIVED: kept for reference; canonical doc is docs/SETUP.md.

---

# Quick Start Guide

## 🚨 CRITICAL: Install Node.js First!

Node.js is **NOT** installed on your system. You must install it before proceeding.

### Install Node.js (Choose One Method)

**Option 1: Homebrew (Recommended)**
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install node
```

**Option 2: Official Installer**
Download from: https://nodejs.org/ (LTS version)

**Option 3: NVM**
```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install --lts
```

Verify installation:
```bash
node --version  # Should show v20.x.x
npm --version   # Should show v10.x.x
```

---

## 📦 After Node.js is Installed

### 1. Install Dependencies
```bash
cd /Users/azurfaic/Desktop/OLX2
npm install
```

### 2. Install FFmpeg
```bash
brew install ffmpeg
```

### 3. Setup Supabase
Follow: `docs/SUPABASE_SETUP.md`

Quick steps:
1. Create project at https://supabase.com
2. Copy API keys
3. Run migration SQL
4. Create storage buckets
5. Create admin user

### 4. Configure Environment
```bash
cp .env.example .env.local
# Edit .env.local with your Supabase credentials
```

### 5. Run Development Server
```bash
npm run dev
```

Open: http://localhost:3000

### 6. Test Login
1. Go to: http://localhost:3000/login
2. Login with admin credentials
3. Access: http://localhost:3000/admin

---

## 📁 Project Structure

```
OLX2/
├── app/              # Next.js pages
├── components/       # React components
├── lib/             # Business logic
├── types/           # TypeScript types
├── db/              # Database migrations
├── docs/            # Documentation
└── public/          # Static assets
```

---

## 🎯 Phase 1 Complete

✅ Project scaffolded
✅ Auth system working
✅ Database schema ready
✅ Admin dashboard created

---

## 📚 Full Documentation

- **SETUP_INSTRUCTIONS.md** - Complete setup guide
- **docs/SUPABASE_SETUP.md** - Supabase configuration
- **PHASE_1_SUMMARY.md** - What was built
- **README.md** - Project overview

---

## 🆘 Troubleshooting

**TypeScript errors?**
→ Run `npm install` first

**Port 3000 in use?**
→ `lsof -ti:3000 | xargs kill -9`

**Supabase connection fails?**
→ Check `.env.local` credentials

**FFmpeg not found?**
→ `brew install ffmpeg`

---

## ✅ Ready for Phase 2?

Once Phase 1 is working, we'll implement:
- Car listing form
- Image uploads
- Car detail pages
- Search & filters

Let me know when you're ready to continue!
