import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

export default function Navbar({ text, language, theme, signedIn, onLanguageChange, onThemeChange }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuButton = useRef(null);
  const links = [
    ["/", text.home],
    [null, text.cropAdvisorNav],
    [null, text.cropDetectionNav],
    ["/crops", text.cultivationGuideNav],
    [null, text.aiAssistantNav],
  ];
  const accountLabel = signedIn ? text.account.title : text.loginNav;

  function closeOnEscape(event) {
    if (event.key === "Escape" && menuOpen) {
      setMenuOpen(false);
      menuButton.current?.focus();
    }
  }

  return (
    <header id="top" className="site-header" data-account-page={pathname === "/account" && !signedIn} onKeyDown={closeOnEscape}>
      <nav className="wrap nav-layout" aria-label={text.navigation}>
        <Link className="brand" href="/" onClick={() => setMenuOpen(false)}>
          <Image className="brand-logo" src="/images/kg-emblem.webp" alt="" width={40} height={40} unoptimized />
          <span className="brand-text">
            <strong>{text.brand}</strong>
            <span className="brand-subtitle">{text.brandSubtitle}</span>
          </span>
        </Link>
        <div className="nav-controls">
          <div className="language-control" role="group" aria-label={text.languageLabel}>
            <button type="button" lang="bn" aria-label="বাংলা" aria-pressed={language === "bn"} onClick={() => onLanguageChange("bn")}>BN</button>
            <button type="button" lang="en" aria-label="English" aria-pressed={language === "en"} onClick={() => onLanguageChange("en")}>EN</button>
          </div>
          <button className="control theme-control" type="button" onClick={onThemeChange}>
            <span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
            <span className="theme-label">{theme === "light" ? text.dark : text.light}</span>
          </button>
          <Link className="nav-account nav-account-desktop" href="/account">
            {accountLabel}
          </Link>
          <button
            ref={menuButton}
            className="control menu-button"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-links"
            aria-label={menuOpen ? text.closeMenu : text.openMenu}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
          </button>
        </div>
        <ul id="primary-links" className="nav-links" data-open={menuOpen}>
          {links.map(([href, label]) => (
            <li key={label}>
              {href ? (
                <Link href={href} aria-current={href === pathname ? "page" : undefined} onClick={() => setMenuOpen(false)}>
                  {label}
                </Link>
              ) : (
                <span className="nav-unavailable" role="link" aria-disabled="true" title={text.navComingSoon}>
                  {label}
                </span>
              )}
            </li>
          ))}
          <li className="nav-account-mobile">
            <Link className="nav-account" href="/account" onClick={() => setMenuOpen(false)}>
              {accountLabel}
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
