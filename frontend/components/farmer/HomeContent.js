"use client";

import { useContext } from "react";
import { SiteCopy } from "../layout/SiteShell";

export default function HomeContent() {
  const text = useContext(SiteCopy);

  return (
    <div>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="lead">{text.lead}</p>
            <h1>{text.title}</h1>
            <p className="hero-intro">{text.intro}</p>
            <a className="primary-button" href="#services">{text.explore} <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-field" aria-hidden="true" />
        </div>
      </section>
      <section className="wrap services-section" id="services">
        <h2>{text.servicesTitle}</h2>
        <div className="service-grid">
          {text.areas.map(([title, description]) => (
            <article className="service-card" key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="about-section" id="about">
        <div className="wrap about-content">
          <h2>{text.aboutTitle}</h2>
          <p>{text.aboutBody}</p>
        </div>
      </section>
    </div>
  );
}
