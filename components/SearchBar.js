"use client";

import { useEffect, useState } from "react";

export default function SearchBar({ onSearch }) {
  const [value, setValue] = useState("");

  // debounce so we're not hitting the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => onSearch(value.trim()), 400);
    return () => clearTimeout(t);
  }, [value, onSearch]);

  return (
    <div className="search-row">
      <input
        className="search-input"
        type="text"
        placeholder="Search keywords (e.g. microplastics, PFAS, hydrology)…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {value && (
        <button className="search-clear" onClick={() => setValue("")} aria-label="Clear search">
          ✕
        </button>
      )}
    </div>
  );
}
