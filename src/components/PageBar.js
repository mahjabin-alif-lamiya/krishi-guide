import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PreferenceControls from "./PreferenceControls";

export default function PageBar({ text, language, theme, onLanguageChange, onThemeChange }) {
  return (
    <header id="top" className="site-header page-bar">
      <nav className="wrap page-bar-layout" aria-label={text.navigation}>
        <Link className="page-back" href="/">
          <ArrowLeft size={17} aria-hidden="true" />
          {text.backHome}
        </Link>
        <Link className="brand page-brand" href="/">
          <Image className="brand-logo" src="/images/kg-emblem.webp" alt="" width={40} height={40} unoptimized />
          <span className="brand-text">
            <strong>{text.brand}</strong>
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
        </div>
      </nav>
    </header>
  );
}
