# F1 hub

A linked hub for the 2026 Formula 1 season: team, driver and race pages, the car and engine explorers, an upgrade timeline and the Ferrari 2027 plan. Set up the same way as Project Honda Accord.

```
Browser ──► Vercel (static files: index.html, config.js)
   └──► Supabase f1-hub (read-only to the public)
            ▲
            └── Edge Function "ingest" ──► OpenF1 API (results, laps, stints)
```

## Supabase (done)

- Project: `f1-hub` (`ffmnpbdzriimujzwgoym`, US East), separate from Project Honda Accord.
- Tables: teams, elements, tech, engines (seeded from the atlas); meetings, sessions, session_drivers, drivers, results, laps, stints (timing); upgrades, pace, notes.
- View: `session_pace` (clean-lap average and best lap per driver per session).
- Everything is public to read; nothing can be written from the browser.

## Waiting on approval

1. **Timing data**: deploy `supabase/functions/ingest` and add two secrets (`INGEST_KEY`), then run `{"action":"meetings"}` once and schedule `{"action":"next"}` every few minutes with pg_cron until every session is loaded. After that, one run after each race weekend.
2. **GitHub**: push this folder to the private repo `f1-hub`.
3. **Vercel**: import the repo. Framework preset Other, no build command, output directory blank.

## Upgrades

The upgrade timeline reads the `upgrades` table. Rows come from the FIA's per-race car presentation documents (team, component, primary reason).
