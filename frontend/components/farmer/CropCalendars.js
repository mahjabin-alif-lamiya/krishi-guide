"use client";

import { useContext, useState } from "react";
import { findCropCalendars } from "../../../src/data/cropCalendars";
import { SiteCopy } from "../layout/SiteShell";

function CalendarChoices({ name, question, options }) {
  return (
    <fieldset className="advisor-choices">
      <legend>{question}</legend>
      <div>
        {Object.entries(options).map(([id, label]) => (
          <label key={id}>
            <input type="radio" name={name} value={id} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function CropCalendars({ inAdvisor = false }) {
  const { crops: text, advisor } = useContext(SiteCopy);
  const [selection, setSelection] = useState(null);
  const results = selection ? findCropCalendars(selection.region, selection.season) : [];

  function search(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSelection({ region: values.get("region"), season: values.get("season") });
  }

  const form = <form onSubmit={search} onChange={() => setSelection(null)}
    className={inAdvisor ? "advisor-calendar-form grid gap-4" : "crop-calendar-form grid gap-3"}>
    {inAdvisor ? <>
      <CalendarChoices name="region" question={advisor.regionQuestion} options={text.regions} />
      <CalendarChoices name="season" question={advisor.seasonQuestion} options={advisor.seasonOptions} />
    </> : <>
      <label>{text.region}
        <select name="region" className="control w-full">
          <option value="">{text.unknown}</option>
          {Object.entries(text.regions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label>{text.season}
        <select name="season" className="control w-full">
          <option value="">{text.unknown}</option>
          {Object.entries(text.seasons).map(([id, label]) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </select>
      </label>
    </>}
    <button className="primary-button w-fit" type="submit">{inAdvisor ? advisor.findCrops : text.search}</button>
  </form>;

  const result = selection && (
    <section aria-live="polite" className={inAdvisor ? "advisor-result" : "crop-calendar-results"}>
      {!results.length ? <p>{selection.region && selection.season
        ? (inAdvisor ? advisor.calendarEmpty : text.empty)
        : (inAdvisor ? advisor.chooseBoth : text.more)}</p> : (
        <>
          {inAdvisor && <h2 className="mb-2">{advisor.availableCrops}</h2>}
          <ul className="service-grid">
            {results.map(({ id, crop, region, season, path }) => (
              <li key={id} className="service-card">
                <h2>{text.names[crop]}</h2>
                <p>{text.regions[region]} · {text.seasons[season]}</p>
                <a className="inline-flex min-h-11 items-center underline" href={`https://www.bamis.gov.bd${path}`}>
                  {inAdvisor ? advisor.cropSchedule : text.source}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );

  return (
    <section className={inAdvisor ? undefined : "crop-calendar-page"}>
      {!inAdvisor && <header className="crop-calendar-header">
        <span className="crop-calendar-kicker">{text.kicker}</span>
        <h1>{text.title}</h1>
        <p>{text.intro}</p>
      </header>}
      {inAdvisor ? <>{form}{result}</> : <div className="crop-calendar-layout">
        <div className="crop-calendar-main">
          <section className="crop-calendar-form-card">
            <div className="crop-calendar-form-heading">
              <span aria-hidden="true">01</span>
              <div><h2>{text.chooseTitle}</h2><p>{text.chooseIntro}</p></div>
            </div>
            {form}
          </section>
          {result}
        </div>
        <aside className="crop-calendar-help">
          <span className="crop-calendar-help-icon" aria-hidden="true">✳</span>
          <p className="crop-calendar-help-label">{text.helpLabel}</p>
          <h2>{text.helpTitle}</h2>
          <p className="crop-calendar-help-copy">{text.helpBody}</p>
          <ul>
            {text.helpPoints.map((point) => <li key={point}><span aria-hidden="true">✓</span>{point}</li>)}
          </ul>
        </aside>
      </div>}
    </section>
  );
}
