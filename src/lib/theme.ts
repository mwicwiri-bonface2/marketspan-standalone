export type ThemeMode = "light" | "dark";
// The pre-paint script in index.html reads this same key; keep them in sync.
const STORAGE_KEY = "ms_theme";
const CHANGE_EVENT = "marketspan-theme-change";

function savedTheme(): ThemeMode | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

export function getTheme(): ThemeMode {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(mode: ThemeMode) {
  document.documentElement.classList.toggle("dark", mode === "dark");
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // A blocked storage area must not prevent changing the current page.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToTheme(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const syncSystemTheme = () => {
    const mode = savedTheme() ?? (media.matches ? "dark" : "light");
    document.documentElement.classList.toggle("dark", mode === "dark");
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", syncSystemTheme);
  media.addEventListener("change", syncSystemTheme);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", syncSystemTheme);
    media.removeEventListener("change", syncSystemTheme);
  };
}
