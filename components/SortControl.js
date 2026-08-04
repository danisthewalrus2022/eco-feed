"use client";

const OPTIONS = [
  { key: "top", label: "Top (last 90 days)" },
  { key: "newest", label: "Newest" },
  { key: "cited", label: "Most Cited (all-time)" },
];

export default function SortControl({ value, onChange }) {
  return (
    <select className="sort-select" value={value} onChange={(e) => onChange(e.target.value)}>
      {OPTIONS.map((o) => (
        <option key={o.key} value={o.key}>
          Sort: {o.label}
        </option>
      ))}
    </select>
  );
}
