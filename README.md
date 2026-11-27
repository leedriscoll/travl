# Travl

A shared trip planner for two. Each trip collects flight, stay, activity and car hire options,
pairs flights with stays to show the cheapest combinations, and checks fares 3 days either side
of your dates so you can see when flying a day earlier is cheaper.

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
| `SERPAPI_KEY` | Live Google Flights prices | serpapi.com, free plan 250 searches/month. A "± 3 days" check uses 7. |
| `GOOGLE_PLACES_KEY` | Real top-rated activities and car hire | Google Cloud, enable "Places API (New)". About 1,000 rated lookups/month free; needs billing set up. |
| `TRAVL_PASSWORD` | The shared password for both of you. Every page and search is locked behind it. | You choose it. Changing it signs every device out. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Trip storage when hosted | supabase.com free plan. Run `supabase/schema.sql`. Server-side only, never exposed to the browser. |

Searches are cached on the server for 6 hours (places for 7 days) to save quota.

## Deploy

Push to GitHub, import into Vercel, add the variables above.
