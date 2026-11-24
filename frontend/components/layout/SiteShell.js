"use client";

import { createContext, useEffect, useState } from "react";
import Navbar from "../../../src/components/Navbar";
import Footer from "../../../src/components/Footer";
import { copy } from "../../lib/uiCopy";

export const SiteCopy = createContext(copy.bn);

const preferenceKey = "krishi-guide-preferences";

export default function SiteShell({ children }) {
  const [language, setLanguage] = useState("bn");
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    let saved;

    try {
      saved = JSON.parse(window.localStorage.getItem(preferenceKey));
    } catch {
      // Preferences still work for this visit if storage is unavailable.
    }

    const initialLanguage = saved?.language === "en" ? "en" : "bn";
    const initialTheme = saved?.theme === "light" || saved?.theme === "dark"
      ? saved.theme
      : systemTheme.matches ? "dark" : "light";

    setLanguage(initialLanguage);
    setTheme(initialTheme);
    document.documentElement.lang = initialLanguage;
    document.documentElement.dataset.theme = initialTheme;
  }, []);

  function updatePreferences(nextLanguage, nextTheme) {
    setLanguage(nextLanguage);
    setTheme(nextTheme);
    document.documentElement.lang = nextLanguage;
    document.documentElement.dataset.theme = nextTheme;

    try {
      window.localStorage.setItem(
        preferenceKey,
        JSON.stringify({ language: nextLanguage, theme: nextTheme }),
      );
    } catch {
      // Keep the current selection when storage is unavailable.
    }
  }

  const text = copy[language];

  return (
    <div className="site-shell" data-language={language}>
      <a className="skip-link" href="#main-content">{text.skip}</a>
      <Navbar
        text={text}
        language={language}
        theme={theme}
        onLanguageChange={() => updatePreferences(language === "bn" ? "en" : "bn", theme)}
        onThemeChange={() => updatePreferences(language, theme === "light" ? "dark" : "light")}
      />
      <SiteCopy.Provider value={text}>{children}</SiteCopy.Provider>
      <Footer text={text} />
    </div>
  );
}
