import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const key = "campus-theme";
function apply(theme) {
  document.documentElement.dataset.theme = theme;
  return theme;
}
try {
  apply(localStorage.getItem(key) === "dark" ? "dark" : "light");
} catch {
  apply("light");
}

export default function ThemeSwitch() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  useEffect(() => {
    function sync(event) {
      if (event.key === key || event.key === null)
        setTheme(apply(event.newValue === "dark" ? "dark" : "light"));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const next = theme === "dark" ? "light" : "dark";
  const label = "Switch to " + next + " mode";
  function toggle() {
    setTheme(apply(next));
    try {
      localStorage.setItem(key, next);
    } catch {
      // Still allow switching when browser storage is disabled.
    }
  }
  return (
    <button type="button" className="themeSwitch" onClick={toggle} title={label} aria-label={label}>
      <Sun size={17} /><Moon size={17} />
    </button>
  );
}
