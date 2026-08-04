"use client";

import { useState } from "react";

const CATEGORY_LABELS = {
  environmental_science: "Env Science",
  environmental_engineering: "Env Engineering",
  water_science: "Water Science",
};

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const days = Math.floor((Date.now() - new Date(dateStr)) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

export default function PaperCard({ paper, saved, onToggleSave }) {
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState(null);
  const [summarizing, setSummarizing] = useState(false);

  const isNews = paper.kind === "news";
  const link = paper.openAccessUrl || paper.doiUrl || paper.landingUrl;

  async function handleSummarize() {
    if (summary || summarizing) return;
    setSummarizing(true);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: paper.title, abstract: paper.abstract }),
      });
      const data = await res.json();
      setSummary(data.summary || "No summary available.");
    } catch {
      setSummary("Couldn't generate a summary right now.");
    } finally {
      setSummarizing(false);
    }
  }

  function handleOpen() {
    window.open(link, "_blank");
  }

  return (
    <article className="card">
      <div className="card-meta">
        <span className="badge">{isNews ? "News" : CATEGORY_LABELS[paper.category] || "Research"}</span>
        <span>{paper.venue || "Unknown source"}</span>
        <span>·</span>
        <span>{timeAgo(paper.date)}</span>
      </div>

      <h2>
        <a href={link} target="_blank" rel="noopener noreferrer" onClick={handleOpen}>
          {paper.title}
        </a>
      </h2>

      {paper.authors.length > 0 && (
        <div className="authors">
          {paper.authors.join(", ")}
          {paper.authors.length === 5 ? " et al." : ""}
        </div>
      )}

      {summary && (
        <div className="summary-box">
          <span className="label">TL;DR</span>
          {summary}
        </div>
      )}

      {paper.abstract && (
        <p className={`abstract ${expanded ? "expanded" : ""}`}>{paper.abstract}</p>
      )}

      <div className="actions">
        {paper.abstract && (
          <button className="action-btn" onClick={() => setExpanded((e) => !e)}>
            {expanded ? "Collapse" : "Expand"}
          </button>
        )}
        {!isNews && (
          <button className="action-btn" onClick={handleSummarize} disabled={summarizing}>
            {summarizing ? "Summarizing…" : "✨ TL;DR"}
          </button>
        )}
        <button className={`action-btn ${saved ? "active" : ""}`} onClick={() => onToggleSave(paper)}>
          {saved ? "★ Saved" : "☆ Save"}
        </button>
        <button className="action-btn" onClick={handleOpen}>
          ↗ Open
        </button>
        {!isNews && (
          <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text-dim)" }}>
            {paper.citedByCount} citations
          </span>
        )}
      </div>
    </article>
  );
}
