"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import FeedTabs from "../components/FeedTabs";
import PaperCard from "../components/PaperCard";
import SearchBar from "../components/SearchBar";
import SortControl from "../components/SortControl";
import ThemeToggle from "../components/ThemeToggle";

const SAVED_KEY = "eco-feed-saved";

export default function Home() {
  const [category, setCategory] = useState("all");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("top");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState([]);
  const sentinelRef = useRef(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) setSaved(JSON.parse(raw));
    } catch {}
  }, []);

  function toggleSave(paper) {
    setSaved((prev) => {
      const exists = prev.some((p) => p.id === paper.id);
      const next = exists ? prev.filter((p) => p.id !== paper.id) : [paper, ...prev];
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      return next;
    });
  }

  const loadPage = useCallback(async (cat, pageNum, q, srt, replace) => {
    if (cat === "saved") return;
    setLoading(true);
    setError(null);
    try {
      if (cat === "news_papers") {
        const [papersRes, newsRes] = await Promise.all([
          fetch(`/api/papers?category=all&page=${pageNum}&q=${encodeURIComponent(q)}&sort=${srt}`).then((r) => r.json()),
          pageNum === 1
            ? fetch(`/api/news?category=all&q=${encodeURIComponent(q)}`).then((r) => r.json())
            : Promise.resolve({ items: null }), // news isn't paginated — only refetch on first page
        ]);
        if (papersRes.error) throw new Error(papersRes.detail || papersRes.error);
        const papers = papersRes.papers || [];

        // News has no citation signal, so on citation-based sorts, give each
        // news item a "baseline" score (this batch's average paper citation
        // count) so it lands mixed into the ranking instead of always at
        // the bottom or forced artificially to the top.
        const avgCitations =
          papers.length && srt !== "newest"
            ? Math.round(papers.reduce((s, p) => s + (p.citedByCount || 0), 0) / papers.length)
            : 0;

        setItems((prev) => {
          let newsBatch = [];
          if (newsRes.items !== null) {
            newsBatch = (newsRes.items || []).map((n) => ({ ...n, citedByCount: avgCitations }));
          }
          const base = replace ? [] : prev;
          const merged = replace ? [...newsBatch, ...papers] : [...base, ...papers];
          const seen = new Set();
          const deduped = merged.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
          deduped.sort((a, b) =>
            srt === "newest" ? (b.date || "").localeCompare(a.date || "") : (b.citedByCount || 0) - (a.citedByCount || 0)
          );
          return deduped;
        });
      } else {
        const res = await fetch(`/api/papers?category=${cat}&page=${pageNum}&q=${encodeURIComponent(q)}&sort=${srt}`);
        const data = await res.json();
        if (data.error) throw new Error(data.detail || data.error);
        setItems((prev) => (replace ? data.papers : [...prev, ...data.papers]));
      }
    } catch (err) {
      setError(String(err.message || err));
    } finally {
      setLoading(false);
    }
  }, []);

  // reset + fetch when category, search query, or sort changes
  useEffect(() => {
    setPage(1);
    if (category !== "saved") {
      loadPage(category, 1, query, sort, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, query, sort]);

  // infinite scroll
  useEffect(() => {
    if (category === "saved") return;
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading) {
          setPage((p) => {
            const next = p + 1;
            loadPage(category, next, query, sort, false);
            return next;
          });
        }
      },
      { rootMargin: "400px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, query, sort, loading]);

  const savedIds = new Set(saved.map((p) => p.id));
  let listToShow = category === "saved" ? saved : items;

  // search + sort applied client-side for the Saved tab (it's a small fixed
  // list, not re-fetched from the API)
  if (category === "saved") {
    if (query) {
      const needle = query.toLowerCase();
      listToShow = listToShow.filter(
        (p) => p.title.toLowerCase().includes(needle) || (p.abstract || "").toLowerCase().includes(needle)
      );
    }
    listToShow = [...listToShow].sort((a, b) =>
      sort === "newest" ? (b.date || "").localeCompare(a.date || "") : (b.citedByCount || 0) - (a.citedByCount || 0)
    );
  }

  return (
    <div className="app">
      <div className="header">
        <div className="header-row">
          <h1>Eco<span>Feed</span></h1>
          <ThemeToggle />
        </div>
        <FeedTabs active={category} onChange={setCategory} />
        <div className="controls-row">
          <SearchBar onSearch={setQuery} />
          <SortControl value={sort} onChange={setSort} />
        </div>
      </div>

      <div className="feed">
        {listToShow.map((paper) => (
          <PaperCard key={paper.id} paper={paper} saved={savedIds.has(paper.id)} onToggleSave={toggleSave} />
        ))}

        {category === "saved" && saved.length === 0 && (
          <div className="status">Nothing saved yet — tap ☆ Save on a paper to keep it here.</div>
        )}
        {category !== "saved" && listToShow.length === 0 && !loading && (
          <div className="status">No results{query ? ` for "${query}"` : ""}.</div>
        )}

        {category !== "saved" && loading && <div className="status">Loading…</div>}
        {error && <div className="status">Couldn't load: {error}</div>}
        {category !== "saved" && <div ref={sentinelRef} className="sentinel" />}
      </div>
    </div>
  );
}
