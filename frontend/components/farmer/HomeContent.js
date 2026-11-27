"use client";

import Image from "next/image";
import Link from "next/link";
import { useContext } from "react";
import {
  ArrowRight,
  Bot,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  CloudSun,
  Info,
  ListChecks,
  Search,
  Sprout,
} from "lucide-react";
import { SiteCopy } from "../layout/SiteShell";

const showcases = [
  { key: "advisor", href: "/crop-advisor", icon: Sprout, illustration: "/images/crop-advisor-farmer.webp" },
  { key: "detect", href: "/crop-detection", icon: Camera, illustration: "/images/crop-detection-farmer.png" },
  { key: "guide", href: "/cultivation-guide", icon: BookOpen, illustration: "/images/cultivation-guide-planting.webp" },
  { key: "assistant", href: "/assistant", icon: Bot, illustration: "/images/ai-assistant-farmer.png" },
  { key: "weather", href: "/weather", icon: CloudSun, illustration: "/images/weather-farmer.png" },
];

const stepIcons = [Search, Sprout, ListChecks, CloudSun];
const stepTints = ["mint", "sky", "amber", "cyan"];

export default function HomeContent() {
  const text = useContext(SiteCopy);

  return (
    <div>
      <section className="photo-hero" aria-labelledby="hero-title">
        <div className="wrap photo-hero-inner">
          <h1 id="hero-title">
            {text.hero.title[0]} <span>{text.hero.title[1]}</span>
          </h1>
          <p className="hero-lead">{text.hero.intro}</p>
          <div className="hero-actions">
            <Link className="button button-light" href="/crop-advisor">
              {text.hero.primary} <ChevronRight aria-hidden="true" size={18} />
            </Link>
            <a className="button button-ghost" href="#how">{text.hero.secondary}</a>
          </div>
        </div>
      </section>

      {showcases.map((item, index) => {
        const copy = text.sections[item.key];
        const Glyph = item.icon;
        return (
          <section
            className={`showcase${item.illustration ? " showcase-illustrated" : ""}${index % 2 === 1 ? " showcase-flip" : ""}`}
            id={item.key}
            key={item.key}
            aria-labelledby={`${item.key}-title`}
          >
            <div className="wrap showcase-grid">
              <div className="showcase-copy">
                <p className="showcase-kicker">{item.illustration && <Glyph size={16} aria-hidden="true" />}{copy.kicker}</p>
                <h2 id={`${item.key}-title`}>{copy.title}</h2>
                <p className="showcase-body">{copy.body}</p>
                <ul className="showcase-points">
                  {copy.points.map((point) => (
                    <li key={point}>
                      <Check aria-hidden="true" size={18} strokeWidth={3} />
                      {point}
                    </li>
                  ))}
                </ul>
                {copy.note && (
                  <p className="showcase-note">
                    <Info aria-hidden="true" size={17} />
                    {copy.note}
                  </p>
                )}
                {item.href ? <Link className="primary-button" href={item.href}>
                  {copy.action} <ArrowRight aria-hidden="true" size={18} />
                </Link> : <p>{text.navComingSoon}</p>}
              </div>
              {item.illustration ? (
                <Image className="showcase-art" src={item.illustration} alt=""
                  width={960} height={768} unoptimized />
              ) : (
                <div className={`showcase-visual tint-${item.tint}`} aria-hidden="true">
                  <Glyph size={110} strokeWidth={1.4} />
                </div>
              )}
            </div>
          </section>
        );
      })}

      <section className="steps-section" id="how" aria-labelledby="steps-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="steps-title">{text.steps.title}</h2>
            <p>{text.steps.subtitle}</p>
          </div>
          <ol className="steps-grid">
            {text.steps.items.map((item, index) => {
              const StepIcon = stepIcons[index] ?? ListChecks;
              return (
                <li className="step-card" key={item.label}>
                  <p className="step-badge">{item.label}</p>
                  <span className={`step-icon tint-${stepTints[index] ?? "mint"}`}>
                    <StepIcon aria-hidden="true" size={24} />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  {index < text.steps.items.length - 1 && (
                    <ChevronRight className="step-arrow" aria-hidden="true" size={20} />
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="about-section" id="about" aria-labelledby="about-title">
        <div className="wrap about-grid">
          <div className="about-head">
            <h2 id="about-title">{text.aboutTitle}</h2>
            <p className="about-lead">{text.aboutIntro}</p>
          </div>
          <ul className="about-points">
            {text.aboutPoints.map((point) => (
              <li key={point.title}>
                <span className="about-point-icon" aria-hidden="true"><Check size={18} strokeWidth={3} /></span>
                <div>
                  <h3>{point.title}</h3>
                  <p>{point.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
