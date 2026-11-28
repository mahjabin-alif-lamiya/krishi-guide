import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import PreferenceControls from "./PreferenceControls";

export default function Navbar({ text, language, theme, signedIn, onLanguageChange, onThemeChange }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuButton = useRef(null);
  const links = [
    ["/", text.home],
    ["/crop-advisor", text.cropAdvisorNav],
    ["/crop-detection", text.cropDetectionNav],
    ["/cultivation-guide", text.cultivationGuideNav],
    ["/assistant", text.aiAssistantNav],
  ];
  const accountLabel = signedIn ? text.dashboardNav : text.loginNav;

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
          <PreferenceControls
            text={text}
            language={language}
            theme={theme}
            onLanguageChange={onLanguageChange}
            onThemeChange={onThemeChange}
          />
          <Link className="nav-account nav-account-desktop" href={signedIn ? "/dashboard" : "/account"}>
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
                href === "/cultivation-guide" ? (
                  <a href={href} aria-current={href === pathname ? "page" : undefined} onClick={() => setMenuOpen(false)}>
                    {label}
                  </a>
                ) : (
                  <Link href={href} aria-current={href === pathname ? "page" : undefined} onClick={() => setMenuOpen(false)}>
                    {label}
                  </Link>
                )
              ) : (
                <span className="nav-unavailable" role="link" aria-disabled="true" title={text.navComingSoon}>
                  {label}
                </span>
              )}
            </li>
          ))}
          <li className="nav-account-mobile">
            <Link className="nav-account" href={signedIn ? "/dashboard" : "/account"} onClick={() => setMenuOpen(false)}>
              {accountLabel}
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
