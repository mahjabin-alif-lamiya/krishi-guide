import { useRef, useState } from "react";

export default function Navbar({ text, language, theme, onLanguageChange, onThemeChange }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const links = [
    ["#top", text.home],
    ["#services", text.services],
    ["#about", text.about],
  ];

  function closeOnEscape(event) {
    if (event.key === "Escape" && menuOpen) {
      setMenuOpen(false);
      menuButton.current?.focus();
    }
  }

  return (
    <header id="top" className="site-header" onKeyDown={closeOnEscape}>
      <nav className="wrap nav-layout" aria-label={text.navigation}>
        <a className="brand" href="#top" onClick={() => setMenuOpen(false)}>{text.brand}</a>
        <div className="nav-controls">
          <button
            className="control language-control"
            type="button"
            onClick={onLanguageChange}
            aria-label={language === "bn" ? "Switch to English" : "বাংলায় বদলান"}
            lang={language === "bn" ? "en" : "bn"}
          >
            <span aria-hidden="true" className={language === "bn" ? "active-language" : undefined}>BN</span>
            <span aria-hidden="true">|</span>
            <span aria-hidden="true" className={language === "en" ? "active-language" : undefined}>EN</span>
          </button>
          <button className="control theme-control" type="button" onClick={onThemeChange}>
            <span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
            <span className="theme-label">{theme === "light" ? text.dark : text.light}</span>
          </button>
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
            <li key={href}><a href={href} onClick={() => setMenuOpen(false)}>{label}</a></li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
