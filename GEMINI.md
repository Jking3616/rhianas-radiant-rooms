# Rhiana's Radiant Rooms LLC™ — Project Brain (`GEMINI.md`)

## 1. Project Identity & Overview
- **Business:** Rhiana's Radiant Rooms LLC™ (Trademarked Residential, Organizing & Janitorial Cleaning Service)
- **Tagline:** *"Get your space Clean & Serene with Rhiana's Radiant Rooms LLC ✨"*
- **Service Area:** Cleveland · Lakewood · Westlake · Pepper Pike, OH (Northeast Ohio)
- **Contact:** `rhianasradiantrooms@gmail.com` | Facebook: [Rhiana's Radiant Rooms](https://www.facebook.com/people/Rhianas-Radiant-Rooms/61577877254751/)
- **Repository Target:** `https://github.com/Jking3616/rhianas-radiant-rooms`

## 2. Architecture & Portability (Mac ↔ Windows)
- **Stack:** Zero-dependency, portable static web application (`index.html`, `styles.css`, `app.js`, local assets in `assets/images/`). Deployable directly to GitHub Pages, Netlify, or Cloudflare Pages with zero build-step lock-in.
- **Cross-Platform Local Dev Server:**
  - Node (`npx serve .` or `npm start`) or Python (`python3 -m http.server 8090` on macOS / `python -m http.server 8090` on Windows).
  - All asset paths use portable relative forward-slash URLs (`./assets/images/...`).

## 3. Core Interactive Mockup Modules
1. **Brand Hero & Trust Bar:** Custom mascot logo, LLC™ & Insured badges, 100% Recommended (5/5 Facebook rating), Northeast Ohio coverage.
2. **Service Menu & Instant Quote Estimator:** Standard Clean, Deep Clean, Glass & Tile Restoration, Room Organization & Reset, Move-In/Move-Out, and Commercial/Janitorial.
3. **Interactive Before & After Drag-Sliders (6 Real Transformations):**
   - Kids' Toy Room Complete Organization Reset
   - Kitchen Refrigerator Interior Deep Clean
   - Frameless Glass Shower Hard-Water Restoration
   - Gold-Framed Textured Shower Deep Clean
   - Vanity & Brass Faucet Revival
   - Westlake Bathroom Tile & Grout Scrub (+ High-Detail Fixtures/Window Sills)
4. **Live Appointment Scheduler:** Interactive service, home size, frequency (One-Time, Weekly -15%, Bi-Weekly -10%, Monthly -5%), date calendar, and time-slot picker.
5. **Multi-Rail Payment & Scheduled Auto-Pay Hub:** Supports **Zelle, Cash App, Venmo, Apple Pay, and Credit/Debit Card (Square / Stripe)** with modes for *Pay Deposit ($35)*, *Schedule Payment for Cleaning Day*, *Recurring Auto-Pay*, and *Pay Existing Invoice*.
6. **Verified Client Reviews:** All 5 authentic Facebook client recommendations.
