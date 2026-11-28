"use client";

import { createContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Navbar from "../../../src/components/Navbar";
import PageBar from "../../../src/components/PageBar";
import Footer from "../../../src/components/Footer";
import { copy } from "../../lib/uiCopy";
import { offlineOwnerKey } from "../../hooks/useFarmSync";
import FarmerWorkspace from "../farmer/FarmerWorkspace";

export const SiteCopy = createContext(copy.bn);
export const SiteAccount = createContext(null);

const preferenceKey = "krishi-guide-preferences";

export default function SiteShell({ children }) {
  const pathname = usePathname();
  const [language, setLanguage] = useState("bn");
  const [theme, setTheme] = useState("light");
  const [account, setAccount] = useState(null);
  const [accountStatus, setAccountStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/farm-offline.js").catch(() => {});
    }

    async function loadAccount() {
      try {
        const response = await fetch("/api/account", {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
        });
        if (!response.ok) throw new Error("Could not load account");
        const data = await response.json();
        if (!controller.signal.aborted) updateAccount(data.account);
      } catch {
        if (!controller.signal.aborted) setAccountStatus("unavailable");
      }
    }

    loadAccount();
    function accountChanged(event) {
      if (event.key !== offlineOwnerKey) return;
      setAccount(null);
      if (navigator.onLine) loadAccount();
      else setAccountStatus("unavailable");
    }
    window.addEventListener("online", loadAccount);
    window.addEventListener("storage", accountChanged);
    return () => {
      controller.abort();
      window.removeEventListener("online", loadAccount);
      window.removeEventListener("storage", accountChanged);
    };
  }, []);

  function updateAccount(value) {
    setAccount(value);
    setAccountStatus("ready");
    try {
      if (value?.id) localStorage.setItem(offlineOwnerKey, value.id);
      else localStorage.removeItem(offlineOwnerKey);
    } catch {
      // Authentication is available even when offline storage is blocked.
    }
  }

  useEffect(() => {
    let saved;

    try {
      saved = JSON.parse(window.localStorage.getItem(preferenceKey));
    } catch {
      // Preferences still work for this visit if storage is unavailable.
    }

    const initialLanguage = saved?.language === "en" ? "en" : "bn";
    const initialTheme = saved?.theme === "light" || saved?.theme === "dark"
      ? saved.theme
      : "light";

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
  const headerProps = {
    text,
    language,
    theme,
    onLanguageChange: (nextLanguage) => updatePreferences(nextLanguage, theme),
    onThemeChange: () => updatePreferences(language, theme === "light" ? "dark" : "light"),
  };

  return (
    <div className="site-shell" data-language={language}>
      <a className="skip-link" href="#main-content">{text.skip}</a>
      {pathname === "/"
        ? <Navbar {...headerProps} signedIn={Boolean(account)} />
        : <PageBar {...headerProps} />}
      <SiteCopy.Provider value={text}>
        <SiteAccount.Provider value={{ account, accountStatus, updateAccount }}>
          <FarmerWorkspace>{children}</FarmerWorkspace>
        </SiteAccount.Provider>
      </SiteCopy.Provider>
      <Footer text={text} workspace={Boolean(account && pathname !== "/")} />
    </div>
  );
}
