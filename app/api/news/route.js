// GET /api/news?category=water_science&q=microplastics
//
// Pulls from ScienceDaily's topic RSS feeds (https://www.sciencedaily.com/newsfeeds.htm) —
// free, no key, no scraping-ToS issues. Normalized to the same shape as /api/papers
// so the feed can render news and papers side by side.

const NEWS_FEEDS = {
  environmental_science: [
    "https://www.sciencedaily.com/rss/earth_climate/environmental_science.xml",
    "https://www.sciencedaily.com/rss/earth_climate/ecology.xml",
    "https://www.sciencedaily.com/rss/earth_climate/ecosystems.xml",
  ],
  environmental_engineering: [
    "https://www.sciencedaily.com/rss/matter_energy/civil_engineering.xml",
    "https://www.sciencedaily.com/rss/earth_climate/renewable_energy.xml",
    "https://www.sciencedaily.com/rss/earth_climate/sustainability.xml",
  ],
  water_science: [
    "https://www.sciencedaily.com/rss/earth_climate/water.xml",
    "https://www.sciencedaily.com/rss/earth_climate/oceanography.xml",
  ],
};

const ALL_CATEGORIES = Object.keys(NEWS_FEEDS);

function parseRSS(xml) {
  const items = [];
  const itemBlocks = xml.match(/<item[\s\S]*?<\/item>/g) || [];
  for (const raw of itemBlocks) {
    const get = (tag) => {
      const m = raw.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`));
      if (!m) return "";
      return m[1]
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/, "$1")
        .replace(/<[^>]+>/g, "")
        .trim();
    };
    items.push({
      title: get("title"),
      link: get("link"),
      pubDate: get("pubDate"),
      description: get("description"),
      guid: get("guid") || get("link"),
    });
  }
  return items;
}

async function fetchFeed(url) {
  try {
    const res = await fetch(url, { next: { revalidate: 1800 } }); // news moves faster than papers
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRSS(xml);
  } catch {
    return [];
  }
}

async function fetchCategory(category, q) {
  const feeds = NEWS_FEEDS[category];
  if (!feeds) return [];

  const results = await Promise.all(feeds.map(fetchFeed));
  let items = results.flat().map((item) => ({
    id: item.guid,
    kind: "news",
    title: item.title,
    authors: [],
    venue: "ScienceDaily",
    date: item.pubDate ? new Date(item.pubDate).toISOString().slice(0, 10) : null,
    doiUrl: null,
    landingUrl: item.link,
    openAccessUrl: null,
    abstract: item.description,
    citedByCount: 0,
    category,
  }));

  if (q) {
    const needle = q.toLowerCase();
    items = items.filter(
      (i) => i.title.toLowerCase().includes(needle) || i.abstract.toLowerCase().includes(needle)
    );
  }

  return items;
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "all";
  const q = (searchParams.get("q") || "").trim();

  try {
    let items;
    if (category === "all") {
      const results = await Promise.all(ALL_CATEGORIES.map((c) => fetchCategory(c, q)));
      const merged = results.flat();
      const seen = new Set();
      items = merged
        .filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    } else {
      items = await fetchCategory(category, q);
    }

    return Response.json({ items });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch news", detail: String(err) }, { status: 500 });
  }
}
