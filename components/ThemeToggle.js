"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    const stored = localStorage.getItem("eco-feed-theme");
    const initial = stored || "dark";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("eco-feed-theme", next);
  }

  return (
    <button className="icon-btn" onClick={toggle} aria-label="Toggle light/dark mode">
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
