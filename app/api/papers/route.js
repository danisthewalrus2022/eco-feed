// GET /api/papers?category=water_science&page=1&q=microplastics&sort=top
//
// Pulls recent works from OpenAlex (https://openalex.org) — a free, no-key-required
// index of ~250M scholarly works. Docs: https://docs.openalex.org
//
// `sort` controls both the OpenAlex query and how much of a "recent" filter
// gets applied — this is what keeps the feed from being wall-to-wall
// same-day, zero-citation papers:
//   top    (default) — most-cited papers published in the last 90 days.
//                       This is the "worth your 3 hours this week" view.
//   newest — every paper, purely by publication date, no citation filter.
//   cited  — most-cited papers of all time, no date filter (landmark work).

const CATEGORY_QUERIES = {
  environmental_science: "environmental science",
  environmental_engineering: "environmental engineering",
  water_science: "water science OR water resources OR hydrology OR water treatment OR water quality",
};

const ALL_CATEGORIES = Object.keys(CATEGORY_QUERIES);
const TOP_WINDOW_DAYS = 90;

function reconstructAbstract(invertedIndex) {
  if (!invertedIndex) return "";
  const positions = [];
  for (const [word, idxs] of Object.entries(invertedIndex)) {
    for (const i of idxs) positions[i] = word;
  }
  return positions.join(" ").trim();
}

function sinceDate(days) {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

async function fetchCategory(category, page, email, keyword, sort) {
  const baseQuery = CATEGORY_QUERIES[category];
  if (!baseQuery) return [];

  const query = keyword ? `(${baseQuery}) AND (${keyword})` : baseQuery;

  const params = new URLSearchParams({
    search: query,
    per_page: "12",
    page: String(page),
  });

  if (sort === "newest") {
    params.set("sort", "publication_date:desc");
  } else {
    // "top" and "cited" both rank by citations; "top" additionally
    // restricts to recent work so old landmark papers don't dominate.
    params.set("sort", "cited_by_count:desc");
    if (sort !== "cited") {
      params.set("filter", `from_publication_date:${sinceDate(TOP_WINDOW_DAYS)}`);
    }
  }

  if (email) params.set("mailto", email);

  const res = await fetch(`https://api.openalex.org/works?${params.toString()}`, {
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`OpenAlex request failed: ${res.status}`);
  }

  const data = await res.json();

  return (data.results || []).map((w) => ({
    id: w.id,
    kind: "paper",
    title: w.title || w.display_name || "Untitled",
    authors: (w.authorships || [])
      .slice(0, 5)
      .map((a) => a.author?.display_name)
      .filter(Boolean),
    venue: w.primary_location?.source?.display_name || w.host_venue?.display_name || null,
    date: w.publication_date,
    doiUrl: w.doi ? `https://doi.org/${w.doi.replace(/^https?:\/\/doi\.org\//, "")}` : null,
    landingUrl: w.primary_location?.landing_page_url || w.id,
    openAccessUrl: w.open_access?.oa_url || null,
    abstract: reconstructAbstract(w.abstract_inverted_index),
    citedByCount: w.cited_by_count ?? 0,
    category,
  }));
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "all";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const q = (searchParams.get("q") || "").trim();
  const sort = searchParams.get("sort") || "top";
  const email = process.env.OPENALEX_EMAIL;

  try {
    let papers;
    if (category === "all") {
      const results = await Promise.all(
        ALL_CATEGORIES.map((c) => fetchCategory(c, page, email, q, sort))
      );
      const merged = results.flat();
      const seen = new Set();
      papers = merged.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
      papers.sort((a, b) =>
        sort === "newest"
          ? (b.date || "").localeCompare(a.date || "")
          : (b.citedByCount || 0) - (a.citedByCount || 0)
      );
    } else {
      papers = await fetchCategory(category, page, email, q, sort);
    }

    return Response.json({ papers, page });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Failed to fetch papers", detail: String(err) }, { status: 500 });
  }
}
