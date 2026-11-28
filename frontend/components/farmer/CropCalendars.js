"use client";

import { useContext, useState } from "react";
import { findCropCalendars, findPublishedCropCalendars } from "../../../src/data/cropCalendars";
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
  const results = selection
    ? (inAdvisor
      ? findCropCalendars(selection.region, selection.season)
      : findPublishedCropCalendars(selection.region, selection.crop))
    : [];

  function search(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSelection({ region: values.get("region"), season: values.get("season"), crop: values.get("crop") });
  }

  const form = <form onSubmit={search} onChange={() => setSelection(null)}
    className={inAdvisor ? "advisor-calendar-form grid gap-4" : "crop-calendar-form grid gap-3"}>
    {inAdvisor ? <>
      <CalendarChoices name="region" question={advisor.regionQuestion} options={text.regions} />
      <CalendarChoices name="season" question={advisor.seasonQuestion} options={advisor.seasonOptions} />
    </> : <>
      <label>{text.region}
        <select name="region" className="control w-full">
          <option value="">{text.chooseArea}</option>
          <option value="all">{text.allRegions}</option>
          {Object.entries(text.regions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label>{text.crop}
        <select name="crop" className="control w-full">
          <option value="">{text.chooseCrop}</option>
          <option value="all">{text.allCrops}</option>
          {Object.entries(text.names).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
    </>}
    <button className="primary-button w-fit" type="submit">{inAdvisor ? advisor.findCrops : text.search}</button>
  </form>;

  const result = selection && (
    <section aria-live="polite" className={inAdvisor ? "advisor-result" : "crop-calendar-results"}>
      {!results.length ? <p>{inAdvisor ? advisor.calendarEmpty : (selection.region || selection.crop ? text.empty : text.chooseFilter)}</p> : (
        <>
          <div className="crop-calendar-results-heading">
            <h2>{inAdvisor ? advisor.availableCrops : text.resultsTitle}</h2>
            <span>{results.length}</span>
          </div>
          <ul className="service-grid">
            {results.map(({ id, crop, region, season, path }) => (
              <li key={id} className="service-card">
                <h2>{text.names[crop]}</h2>
                <p>{region ? text.regions[region] : text.chooseBamisArea}{season ? ` · ${text.seasons[season]}` : ""}</p>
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
