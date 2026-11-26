"use client";

import Link from "next/link";
import { useContext } from "react";
import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  CloudSun,
  Languages,
  Leaf,
  ListChecks,
  MapPin,
  Search,
  Sprout,
  WifiOff,
} from "lucide-react";
import { SiteCopy } from "../layout/SiteShell";

const icons = {
  sprout: Sprout,
  leaf: Leaf,
  clipboard: ClipboardList,
  weather: CloudSun,
  offline: WifiOff,
  language: Languages,
  map: MapPin,
  search: Search,
  calendar: CalendarDays,
  tasks: ListChecks,
};

const tints = ["sky", "amber", "mint", "violet", "cyan", "rose"];

function Icon({ name, ...props }) {
  const Glyph = icons[name] ?? Sprout;
  return <Glyph aria-hidden="true" {...props} />;
}

export default function HomeContent() {
  const text = useContext(SiteCopy);

  return (
    <div>
      <section className="photo-hero" aria-labelledby="hero-title">
        <div className="wrap photo-hero-inner">
          <p className="hero-eyebrow">{text.hero.eyebrow}</p>
          <h1 id="hero-title">{text.hero.title}</h1>
          <p className="hero-lead">{text.hero.intro}</p>
          <div className="hero-actions">
            <Link className="button button-light" href="/crops">
              {text.hero.primary} <ChevronRight aria-hidden="true" size={18} />
            </Link>
            <a className="button button-ghost" href="#how">{text.hero.secondary}</a>
          </div>
          <p className="hero-note">{text.hero.note}</p>
        </div>
      </section>

      <section className="wrap services-section" id="services" aria-labelledby="features-title">
        <div className="section-head">
          <h2 id="features-title">{text.features.title}</h2>
          <p>{text.features.subtitle}</p>
        </div>
        <div className="feature-grid">
          {text.features.items.map((item, index) => (
            <article className={`feature-card tint-${tints[index % tints.length]}`} key={item.title}>
              <span className="feature-icon"><Icon name={item.icon} size={22} /></span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <span className="feature-watermark"><Icon name={item.icon} size={96} /></span>
            </article>
          ))}
        </div>
      </section>

      <section className="steps-section" id="how" aria-labelledby="steps-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="steps-title">{text.steps.title}</h2>
            <p>{text.steps.subtitle}</p>
          </div>
          <ol className="steps-grid">
            {text.steps.items.map((item, index) => (
              <li className="step-card" key={item.title}>
                <p className="step-badge">
                  <span className="step-number" aria-hidden="true">{index + 1}</span>
                  {text.steps.stepLabel}
                </p>
                <span className={`step-icon tint-${tints[index % tints.length]}`}>
                  <Icon name={item.icon} size={24} />
                </span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                {index < text.steps.items.length - 1 && (
                  <ChevronRight className="step-arrow" aria-hidden="true" size={20} />
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="wrap">
        <section className="cta-band" aria-labelledby="cta-title">
          <div>
            <h2 id="cta-title">{text.cta.title}</h2>
            <p>{text.cta.body}</p>
          </div>
          <Link className="button button-lime" href="/crops">
            {text.cta.action} <ChevronRight aria-hidden="true" size={18} />
          </Link>
        </section>
      </div>

      <section className="about-section" id="about">
        <div className="wrap about-content">
          <h2>{text.aboutTitle}</h2>
          <p>{text.aboutBody}</p>
        </div>
      </section>
    </div>
  );
}
