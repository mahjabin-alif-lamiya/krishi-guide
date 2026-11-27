export default function PreferenceControls({ text, language, theme, onLanguageChange, onThemeChange }) {
  return (
    <>
      <div className="language-control" role="group" aria-label={text.languageLabel}>
        <button type="button" lang="bn" aria-label="বাংলা" aria-pressed={language === "bn"} onClick={() => onLanguageChange("bn")}>BN</button>
        <button type="button" lang="en" aria-label="English" aria-pressed={language === "en"} onClick={() => onLanguageChange("en")}>EN</button>
      </div>
      <button className="control theme-control" type="button" onClick={onThemeChange}>
        <span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
        <span className="theme-label">{theme === "light" ? text.dark : text.light}</span>
      </button>
    </>
  );
}
