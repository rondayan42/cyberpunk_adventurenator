# CYBERPUNK RED // ADVENTURENATOR STUDIO

A complete local writing studio, interactive **Beat Chart Flowchart Editor**, worldbuilding suite, and **Automatic PDF Adventure Maker** built specifically for **Cyberpunk RED** (Core Rulebook v1.22, *Tales of the RED*, *Danger Gal Dossier*, and community best practices).

Designed for **every kind of Cyberpunk RED adventure**—Screamsheet One-Shots, Multi-Session Gigs, *Hope Reborn*-style Mini-Campaigns, Full Campaigns, and Living Night City District Sandboxes.

---

## Quick Start

### 1. PC Mode (Primary — Local Python Server + Automatic Playwright PDF)
1. Double-click **`start_studio.bat`**, OR run in terminal:
   ```powershell
   python run.py
   ```
2. Opens automatically at **`http://127.0.0.1:8045`** (shows green **`PC SERVER`** badge).
3. Saves projects directly to `data/projects/` and compiles PDFs automatically via Playwright Headless Chromium into `exports/`.

### 2. Phone / Serverless Offline Mode (No Server Needed — iPhone, Android & Tablet)
The exact same `frontend/` folder automatically runs **100% serverless** (shows cyan **`OFFLINE PWA`** badge) using browser **IndexedDB**, a client-side Cyberpunk RED engine, touch-friendly Beat Chart controls (finger drag, pinch-to-zoom, tap-to-connect **`🔗 Link`**), and native browser **Print / Save as PDF**.

**How to put it on your phone for free (zero server to maintain):**
1. Push this repository to GitHub (the included `.github/workflows/deploy-pages.yml` workflow automatically publishes `frontend/` to GitHub Pages).
2. In your GitHub repo: **Settings → Pages → Source: GitHub Actions**.
3. Open your GitHub Pages URL once on your phone:
   - **iPhone (Safari):** Tap **Share → Add to Home Screen**.
   - **Android (Chrome):** Tap **Menu (⋮) → Install app / Add to Home screen**.
4. After opening once, the Service Worker caches the entire studio so it works **even completely offline**!

**Syncing Adventures Between Phone & PC:**
- Tap **PDF Maker & Audit → ⬇ Backup JSON** to save a `.json` adventure file (e.g., to iCloud Drive / Google Drive / OneDrive).
- On the other device, open **Project Library → ⬆ Import Adventure JSON**!

*(Tip: If you edit `backend/srd_data.py` or `backend/seed_samples.py`, run `python backend/export_static_data.py` to refresh the static PWA JSON bundles.)*

Two complete sample projects are pre-loaded in both PC and Phone modes so you can explore right away:
- **REDLINE EXTRACTION** — Full 4-hour Night City Screamsheet One-Shot (branching 8-beat chart, 6 NPCs, 2 balanced encounters, branching 6-floor NET Architecture with Imp Demon, NCT Screamsheet, ZChat log, Leaked Corp Memo).
- **ASHES OF THE GLEN** — 3-Episode District Sandbox / Mini-Campaign demonstrating the **Master Campaign Arc Beat Chart** linked to multiple Episode Beat Charts and persistent Faction Clocks.

---

## What's Included in the Studio

1. **01 // Overview & Mission Brief**: Scope/Format selector (One-Shot, Multi-Session, Mini-Campaign, Full Campaign, District Sandbox), Night City Zone & District presets, Player Pitch, *The Rest of the Story* (GM Secret Truth), Hub & Campaign Frame, Mood & Atmosphere notes, Lifepath Hooks, all 10 Role Spotlights, and custom Cover upload.
2. **02 // Factions & Ticking Clocks**: Web of Power faction tracker (with 1-click Corebook Gang import) + interactive clickable SVG Countdown/Progress Clocks (4/6/8/10 segments).
3. **03 // Interactive Beat Chart Flowchart Editor**:
   - Full pan/zoom/snap drag-and-drop flowchart canvas supporting both **Episode Beat Charts** and a **Master Campaign Arc Chart** linking multiple Episodes.
   - Drag output ports (`●`) to create curved, labeled branching paths (`Main Path`, `Branch / Choice`, `Fail Forward`, `Secret / Side`).
   - All **48 official Corebook Beat Subtypes** (p. 397–407) with live rule descriptions.
   - Real-time **Corebook Beat Chart Validator** (checks the 3 Golden Rules, alternating Development/Cliffhanger rhythm, orphan nodes, and 30-min/beat session time budget) + Auto-Layout (`LR` / `TB`) + Vector SVG export.
4. **04 // Episodes & Scene Manuscript**: Distraction-free long-form scene writer synced 1:1 with Beat Charts—Read-Aloud boxes, GM Notes (with Markdown bold/italic support), Clues, Skill Check DV Tables, *Losing the Beat* Fail-Forward contingencies, and entity tagging.
5. **05 // Locations & Tactical Maps**: Night City Zones, Districts, Threat Ratings, Law/Corp response times, Cover HP room breakdowns, and tactical map image uploads.
6. **06 // Cast & Statblock Forge**: Full Corebook / *Danger Gal Dossier* 10-STAT blocks (with 1-click Auto-Calc HP formula), **JonJonTheWise 3-Goon Method** Combat Number mode, Narrative contact mode, plus **1-click spawn for all 10 official Corebook Mooks, Lieutenants, Mini-Bosses & Bosses** (p. 412–416).
7. **07 // Combat Encounters & Street Tables**: Automatic Corebook Encounter Balance calculator (`1 Mook = 1 PC, 1 Lt = 2 PCs, 1 Mini-Boss = 3 PCs, 1 Boss = 4 PCs`) + Regional Street Random Encounter table builder.
8. **08 // NET Architecture Designer**: Vertical branching elevator floor builder, **1-click official Corebook 3d6 NET Architecture generator** (p. 210–211), automatic Home Security 2045 Eurobuck cost calculator (p. 217–218), all 12 Black ICE & 3 Demons & 18 Defenses, and live Vector SVG elevator diagram preview.
9. **09 // Screamsheets & Player Handouts**: Live **Night City Today (NCT)** Screamsheet newspaper builder (faithful to Corebook p. 427–429), Encrypted Agent ZChat threads, Classified Corporate Memos, and Image Props.
10. **10 // Rewards, Loot & IP**: Corebook Job Payout tiers (500eb / 1,000eb / 2,000eb), Salvage/Loot price-category ledger, Playstyle Improvement Point benchmarks (Warrior/Socializer/Explorer/Roleplayer), Reputation events, and Sequel Hooks.
11. **11 // Readiness Audit & Automatic PDF Maker**:
    - Pre-flight completeness audit checking all adventure components.
    - Live HTML book preview + 1-click Chromium PDF generation saved directly to `exports/`.
    - **3 Visual Themes**: *Official Cyberpunk RED Book*, *Noir Dark Digital/VTT*, and *Low-Ink Print Friendly*.
    - **3 Packet Modes**: *Complete GM Adventure Book*, *Spoiler-Free Player Handout Packet*, and *GM Compact Runbook*.
    - Embeds crisp vector SVG Beat Charts, vector NET Architecture Elevator Diagrams, vector Countdown Clocks, procedural or custom Cover Art, and tear-out Screamsheets.
12. **Slide-Over GM Reference Screen**: Always one click away—Core Skill DVs, Ranged Weapon DV table, Beat Rules, Black ICE & Demons stats, Night City Districts & Gangs, Economy/IP tables, and an instant Random Gig Seed generator.

---

## Project Files & Exports

- Saved adventures/campaigns (human-readable JSON): `data/projects/`
- Uploaded cover/map/prop images: `data/assets/`
- Generated publication PDFs: `exports/`
