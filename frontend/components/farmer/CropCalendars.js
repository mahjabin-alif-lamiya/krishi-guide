"use client";

import { useContext, useState } from "react";
import { findCropCalendars } from "../../../src/data/cropCalendars";
import { SiteCopy } from "../layout/SiteShell";

export default function CropCalendars() {
  const { crops: text } = useContext(SiteCopy);
  const [selection, setSelection] = useState(null);
  const results = selection ? findCropCalendars(selection.region, selection.season) : [];

  function search(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSelection({ region: values.get("region"), season: values.get("season") });
  }

  return (
    <section>
      <h1 className="text-3xl">{text.title}</h1>
      <p className="mt-3 max-w-xl">{text.intro}</p>
      <form onSubmit={search} className="service-card my-4 grid max-w-lg gap-3">
        <label>{text.region}
          <select name="region" className="control w-full">
            <option value="">{text.unknown}</option>
            {Object.entries(text.regions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label>{text.season}
          <select name="season" className="control w-full">
            <option value="">{text.unknown}</option>
            {Object.entries(text.seasons).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <button className="primary-button w-fit" type="submit">{text.search}</button>
      </form>
      {selection && (
        <section aria-live="polite">
          {!results.length ? <p>{selection.region && selection.season ? text.empty : text.more}</p> : (
            <ul className="service-grid">
              {results.map(({ id, crop, region, season, path }) => (
                <li key={id} className="service-card">
                  <h2>{text.names[crop]}</h2>
                  <p>{text.regions[region]} · {text.seasons[season]}</p>
                  <a className="inline-flex min-h-11 items-center underline" href={`https://www.bamis.gov.bd${path}`}>{text.source}</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  );
}
