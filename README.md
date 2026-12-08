# Atelier Exhibition & Shop

An online art exhibition, Tech-Blueprint shop, "Know Your Artist" profile, and mobile-first `/admin` dashboard built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase (with a built-in local JSON fallback).

---

## 1. Run Locally

### Prerequisites
- **Node.js 20+** (tested on Node 24)
- **Python 3.10+ with Pillow** (only needed if you want to re-run the zip image importer)

### Start the site
```powershell
cd exhibition-site
npm install
npm run dev
```

Open in your browser:
- **Desktop:** http://localhost:3000
- **Phone (same Wi-Fi):** use the `Network:` URL printed by `npm run dev` (e.g. `http://192.168.1.32:3000`).
  - If your PC's local IP changes, add the new IP to `allowedDevOrigins` in `next.config.ts` and restart `npm run dev`.

---

## 2. Pages & Admin Access

| Route | Purpose |
|---|---|
| `/` | Exhibition Home — dark tilted 3D wall hero, 3D circular gallery, frosted folder collections, artist teaser (phones automatically get a dedicated touch-first mobile layout) |
| `/buy` | Tech-Blueprint shop with collection filters, `ALL / AVAILABLE` toggle, search, and FAQ |
| `/buy/[id]` | Artwork detail page with technical specs, Add to Cart, and pre-filled Email Inquiry |
| `/buy/cart` | Cart & Order Request form (online payment stays off until enabled in `/admin`) |
| `/artist` | "Know Your Artist" biography, statement, contact details, and exhibition moments |
| `/admin` | Mobile-friendly dashboard to edit works, upload photos, rename/hide collections, manage orders, edit artist info, and toggle online payments |

- **Local dev admin password:** `admin123` (override anytime by setting `ADMIN_PASSWORD` in `.env.local`).

---

## 3. Data & Database Modes

### Local Mode (Default — Zero Setup)
When `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are not set, the app reads and writes directly to `data/catalogue.json` and serves images from `public/art/`. Changes made in `/admin` persist to `data/catalogue.json`.

### Supabase Mode (Access `/admin` From Your Phone Anywhere)
1. Create a free project at https://supabase.com.
2. Open the **SQL Editor** in Supabase and run the entire contents of `supabase/schema.sql`.
3. Copy `.env.example` to `.env.local` and fill in your credentials:
   ```env
   ADMIN_PASSWORD=your-strong-password
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

   # Optional: email alerts to the artist on new order requests
   RESEND_API_KEY=
   ORDER_FROM_EMAIL=
   ```
4. Upload all 370 images and seed the database from `data/catalogue.json`:
   ```powershell
   $env:SUPABASE_URL="https://your-project.supabase.co"
   $env:SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
   node scripts/seed-supabase.mjs
   ```
5. Deploy `exhibition-site/` to **Vercel** (or any Node host) with the same environment variables set in your hosting dashboard.

---

## 4. Re-Importing Images From `clustered/*.zip` (Optional)

All 370 artworks are already extracted and converted to WebP under `public/art/` and indexed in `data/catalogue.json`. If you ever re-cluster your zips and want to regenerate them:

```powershell
cd exhibition-site
python scripts/import_clustered.py ../clustered
```

---

## 5. Tests & Production Build

```powershell
cd exhibition-site

# Run unit & contract tests (Vitest)
npm test

# Type-check
npx tsc --noEmit

# Production build & start
npm run build
npm start
```
