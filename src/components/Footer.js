import Image from "next/image";
import Link from "next/link";

export default function Footer({ text, workspace = false }) {
  const explore = [
    ["/", text.home],
    ["/#how", text.steps.title],
    ["/#about", text.about],
  ];
  const services = [
    ["/#advisor", text.navAdvisor],
    ["/#detect", text.navDetect],
    ["/#guide", text.navGuide],
    ["/assistant", text.navAssistant],
    ["/#weather", text.sections.weather.kicker],
  ];
  const year = new Date().getFullYear();

  return (
    <footer className={`site-footer${workspace ? " workspace-site-footer" : ""}`}>
      {workspace && <div className="workspace-footer-rail" aria-hidden="true" />}
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Link className="footer-logo" href="/">
            <Image src="/images/kg-emblem.webp" alt="" width={40} height={40} unoptimized />
            <strong>{text.brand}</strong>
          </Link>
          <p>{text.footerTagline}</p>
        </div>

        <nav className="footer-column" aria-label={text.footerExplore}>
          <h2>{text.footerExplore}</h2>
          <ul>
            {explore.map(([href, label]) => (
              <li key={label}><Link href={href}>{label}</Link></li>
            ))}
          </ul>
        </nav>

        <nav className="footer-column" aria-label={text.footerServices}>
          <h2>{text.footerServices}</h2>
          <ul>
            {services.map(([href, label]) => (
              <li key={label}><Link href={href}>{label}</Link></li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="footer-bottom">
        <div className="wrap footer-bottom-inner">
          <p>© {year} {text.brand}. {text.footerRights}.</p>
        </div>
      </div>
    </footer>
  );
}
