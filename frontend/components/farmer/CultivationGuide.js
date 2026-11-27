"use client";

import Link from "next/link";
import { useContext } from "react";
import {
  ArrowRight,
  CalendarDays,
  Droplets,
  Info,
  Leaf,
  ListChecks,
  ShoppingBasket,
  Sprout,
  Tractor,
  Wheat,
} from "lucide-react";
import { SiteCopy } from "../layout/SiteShell";
import { cropPlanLink, planCropName } from "../../../src/lib/cropPlan";

const stepIcons = [Tractor, Sprout, Wheat, Droplets, Leaf, ShoppingBasket];
const stepTints = ["mint", "amber", "sky", "cyan", "violet", "rose"];

export default function CultivationGuide({ crop }) {
  const { guide, advisor } = useContext(SiteCopy);
  const cropName = planCropName(advisor, crop);

  return (
    <div>
      <section className="page-hero" aria-labelledby="guide-title">
        <div className="wrap">
          <p className="page-hero-kicker">{guide.kicker}</p>
          <h1 id="guide-title">{guide.title}</h1>
          <p className="page-hero-lead">{guide.intro}</p>
        </div>
      </section>

      <section className="guide-steps-section" aria-labelledby="guide-steps-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="guide-steps-title">{guide.stepsTitle}</h2>
            <p>{guide.stepsIntro}</p>
          </div>

          <ol className="guide-steps">
            {guide.steps.map((step, index) => {
              const Glyph = stepIcons[index] ?? ListChecks;
              return (
                <li className="guide-step" key={step.title} data-step={index + 1}>
                  <div className="guide-step-head">
                    <span className={`guide-step-icon tint-${stepTints[index] ?? "mint"}`}>
                      <Glyph aria-hidden="true" size={22} />
                    </span>
                    <p className="guide-step-count">
                      {index + 1} / {guide.steps.length}
                    </p>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="guide-note-section" aria-labelledby="guide-note-title">
        <div className="wrap">
          <div className="guide-note">
            <span className="guide-note-icon" aria-hidden="true">
              <Info size={22} />
            </span>
            <div className="guide-note-body">
              <h2 id="guide-note-title">{guide.noteTitle}</h2>
              <p>{guide.noteBody}</p>
              <p className="guide-sources-label">{guide.sourcesLabel}</p>
              <ul className="guide-sources">
                <li>
                  <a href="https://www.bamis.gov.bd" target="_blank" rel="noreferrer">
                    {guide.sourceBamis} <ArrowRight size={15} aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a href="https://dae.gov.bd" target="_blank" rel="noreferrer">
                    {guide.sourceDae} <ArrowRight size={15} aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap">
        <div className="cta-band">
          <div className="cta-band-copy">
            <h2>{guide.calendarTitle}</h2>
            <p>{guide.calendarBody}</p>
          </div>
          <div className="cta-band-actions">
            <Link className="button button-lime" href="/crops">
              <CalendarDays size={18} aria-hidden="true" /> {guide.calendarAction}
            </Link>
            <Link className="button button-ghost" href={cropName ? cropPlanLink("/farms", crop) : "/crop-advisor"}>
              {cropName ? `${advisor.startPlan} · ${cropName}` : guide.advisorAction} <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
