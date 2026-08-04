# EcoFeed

A scrollable, social-media-style feed of environmental science, environmental
engineering, and water science research — built for a **weekly check-in**,
not a doomscroll: the default view surfaces the most-cited work from the
last 90 days rather than a flat firehose of everything published today.

## How it works

- **Papers**: [OpenAlex](https://openalex.org) — free, no key, ~250M scholarly
  works updated daily. (Not Google Scholar — no public API, and scraping it
  violates its terms of service.)
- **News**: [ScienceDaily](https://www.sciencedaily.com/newsfeeds.htm)'s
  topic RSS feeds — free, no key, updated hourly. The **News & Papers** tab
  merges both by the current sort; the topic tabs show papers only.
- **Search**: narrows the current tab's topic by your keyword (e.g.
  "microplastics" on Water Science searches "water science AND
  microplastics").
- **Sort** — three options, this is the main thing that keeps the feed from
  being spammy:
  - **Top (last 90 days)** — default. Most-cited papers published in the
    last 90 days. A brand-new paper needs time to earn citations, so this
    naturally favors work that's both recent *and* already getting
    attention from other researchers, instead of every same-day paper with
    zero citations yet.
  - **Newest** — pure publication date, no citation filter, for when you
    want to see literally everything just published.
  - **Most Cited (all-time)** — landmark papers regardless of age, useful
    for background reading rather than "what's new."
- **TL;DR summaries**: on-demand only (tap the button), via the Claude API,
  so you're not paying to summarize cards nobody opens.
- **Light/dark mode**: toggle in the top right, persisted per-browser.
- **Saved**: bookmarks via localStorage — per-device, no login system.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000. The feed and news work with zero configuration;
`ANTHROPIC_API_KEY` is only needed for the TL;DR button.

## Deploy it for real

1. Push this folder to a GitHub repo (make sure `app/` and `components/`
   are actually committed — GitHub's drag-and-drop web uploader sometimes
   silently drops folders; if in doubt, use
   [GitHub Desktop](https://desktop.github.com) instead).
2. Go to https://vercel.com/new and import the repo.
3. In Environment Variables, add `ANTHROPIC_API_KEY`.
4. Deploy.

No database is required — everything is fetched live on each request, with
short caching to be a polite API citizen.

## Ideas for where to take this next

- **Weekly email digest** instead of (or alongside) the live feed — a
  scheduled job (Vercel Cron) that emails the week's Top results, matching
  your actual check-in cadence even more directly.
- **Accounts + server-side saves** so bookmarks sync across devices — add
  Supabase (Postgres + auth, free tier).
- **More news sources** — the RSS-parsing pattern in `app/api/news/route.js`
  works for any other feed (Reuters Environment, Inside Climate News, Yale
  Climate Connections all have public RSS feeds).
- **Follow specific authors/journals** — filter OpenAlex by `author.id` or
  `source.id` instead of a fixed topic query.
