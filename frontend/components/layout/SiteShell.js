"use client";

import { createContext, useEffect, useState } from "react";
import Navbar from "../../../src/components/Navbar";
import Footer from "../../../src/components/Footer";
import { copy } from "../../lib/uiCopy";

export const SiteCopy = createContext(copy.bn);
export const SiteAccount = createContext(null);

const preferenceKey = "krishi-guide-preferences";

export default function SiteShell({ children }) {
  const [language, setLanguage] = useState("bn");
  const [theme, setTheme] = useState("light");
  const [account, setAccount] = useState(null);
  const [accountStatus, setAccountStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    async function loadAccount() {
      try {
        const response = await fetch("/api/account", { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load account");
        const data = await response.json();
        setAccount(data.account);
        setAccountStatus("ready");
      } catch {
        if (!controller.signal.aborted) setAccountStatus("unavailable");
      }
    }

    loadAccount();
    return () => controller.abort();
  }, []);

  function updateAccount(value) {
    setAccount(value);
    setAccountStatus("ready");
  }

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
        signedIn={Boolean(account)}
        onLanguageChange={(nextLanguage) => updatePreferences(nextLanguage, theme)}
        onThemeChange={() => updatePreferences(language, theme === "light" ? "dark" : "light")}
      />
      <SiteCopy.Provider value={text}>
        <SiteAccount.Provider value={{ account, accountStatus, updateAccount }}>
          {children}
        </SiteAccount.Provider>
      </SiteCopy.Provider>
      <Footer text={text} />
    </div>
  );
}
