# Travl

A shared trip planner for two, built around the whole trip's cost.

- **Start a trip**: anywhere you like (a town, region or holiday park): Travl finds the airports near it that your home airports fly to directly. Or "Surprise me" to see every place your airports fly to directly, cheapest first, with an optional one-search check of your exact dates.
- **Flights**: a date × airport grid, ±2 days, from Bristol, Cardiff and every London airport. One search per day covers all eight airports.
- **Stays**: added by hand, a link plus the price for each day you could arrive (parks have changeover days). Pasting a link fills in its name and picture.
- **Combos**: every flight and stay that line up, ranked by total cost, with a Bristol/Cardiff or London filter.
- **Shortlist**: each of you marks a favourite, then pick one to book. Travl lists the booking links; it never books anything.
- **Explore**: top-rated things to do (with photos) and car hire desks.

Pictures come from Google Places. Without a key, drawn scenes stand in.

## Run it locally

```bash
npm install
cp .env.example .env.local   # all keys optional
npm run dev                  # http://localhost:3000
```

With no keys it runs on sample flight prices and sample places, with no password, and keeps trips in `.data/trips.json`.

## Keys

| Variable | What it switches on | Where |
|---|---|---|
| `SERPAPI_KEY` | Live Google Flights prices and the route list | serpapi.com, free plan 250 searches/month. A ±2-day grid uses 5 searches. The route list (what each home airport flies to) uses 8 searches and refreshes at most once a week, about 35 a month. Pricing exact dates in Surprise me uses 1. |
| `GOOGLE_PLACES_KEY` | Real top-rated activities, car hire and destination photos | Google Cloud, enable "Places API (New)". About 1,000 rated lookups/month free; needs billing set up. |
| `TRAVL_PASSWORD` | The shared password for both of you. Every page and search is locked behind it. | You choose it. Changing it signs every device out. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Trip storage and the weekly route list when hosted | supabase.com free plan. Run `supabase/schema.sql` (safe to run again; it adds the `kv` table for the route list). Server-side only, never exposed to the browser. |

Searches are cached on the server for 6 hours (places for 7 days) to save quota. The route list is kept in Supabase and refreshed only when it's over a week old, the next time someone opens New trip.

Finding airports near a place uses Google Places when its key is set, otherwise OpenStreetMap's free Nominatim. Airport locations come from [OurAirports](https://ourairports.com/data/) (public domain), bundled in `src/lib/server/airports-data.json`.

## Deploy

Push to GitHub, import into Vercel, add the variables above.
