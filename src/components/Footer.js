import Link from "next/link";

export default function Footer({ text }) {
  return (
    <footer className="site-footer">
      <div className="wrap footer-content">
        <div>
          <strong>{text.brand}</strong>
          <p>{text.footer}</p>
        </div>
        <nav aria-label={text.footerNavigation} className="footer-links">
          <Link href="/#services">{text.services}</Link>
          <Link href="/#about">{text.about}</Link>
        </nav>
        <a className="footer-top" href="#top">{text.back} <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
  );
}
