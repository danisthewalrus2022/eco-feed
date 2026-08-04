"use client";

const TABS = [
  { key: "all", label: "For You" },
  { key: "news_papers", label: "News & Papers" },
  { key: "environmental_science", label: "Env Science" },
  { key: "environmental_engineering", label: "Env Engineering" },
  { key: "water_science", label: "Water Science" },
  { key: "saved", label: "Saved" },
];

export default function FeedTabs({ active, onChange }) {
  return (
    <div className="tabs">
      {TABS.map((t) => (
        <button
          key={t.key}
          className={`tab ${active === t.key ? "active" : ""}`}
          onClick={() => onChange(t.key)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
