"use client";

import { useContext, useEffect, useMemo, useState } from "react";
import { Cloud, CloudDrizzle, CloudFog, CloudRain, CloudSun, Droplets, MapPin, Search, Sun, Sunrise, Thermometer, Wind, Zap } from "lucide-react";
import { SiteCopy } from "../layout/SiteShell";
import { weatherCopy } from "../../lib/weatherCopy";

function weatherLabel(code, text) {
  if (code === 0) return text.codes.clear;
  if (code === 1) return text.codes.mainlyClear;
  if (code === 2) return text.codes.partlyCloudy;
  if (code === 3) return text.codes.overcast;
  if ([45, 48].includes(code)) return text.codes.fog;
  if (code >= 51 && code <= 57) return text.codes.drizzle;
  if (code >= 61 && code <= 67) return text.codes.rain;
  if ((code >= 71 && code <= 77) || [85, 86].includes(code)) return text.codes.snow;
  if (code >= 80 && code <= 82) return text.codes.showers;
  if (code >= 95) return text.codes.storm;
  return text.codes.unknown;
}

function WeatherIcon({ code, size = 25 }) {
  if (code === 0 || code === 1) return <Sun size={size} />;
  if (code === 2) return <CloudSun size={size} />;
  if (code === 3) return <Cloud size={size} />;
  if (code === 45 || code === 48) return <CloudFog size={size} />;
  if (code >= 51 && code <= 57) return <CloudDrizzle size={size} />;
  if (code >= 61 && code <= 82) return <CloudRain size={size} />;
  if (code >= 95) return <Zap size={size} />;
  return <CloudSun size={size} />;
}

function dayName(date, language, todayLabel, index) {
  if (index === 0) return todayLabel;
  return new Intl.DateTimeFormat(language === "bn" ? "bn-BD" : "en-US", { weekday: "short" })
    .format(new Date(`${date}T12:00:00+06:00`));
}

export default function WeatherPanel() {
  const site = useContext(SiteCopy);
  const language = site.home === "Home" ? "en" : "bn";
  const text = weatherCopy[language];
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [place, setPlace] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [days, setDays] = useState(7);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function searchPlaces(term) {
    const value = term.trim();
    if (!value) {
      setError("required");
      return;
    }
    setSearching(true);
    setError(false);
    setPlaces([]);
    try {
      const params = new URLSearchParams({ name: value, count: "8", language, format: "json", countryCode: "BD" });
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
      if (!response.ok) throw new Error("geocoding unavailable");
      const data = await response.json();
      const matches = (data.results || []).filter((item) => item.country_code === "BD");
      if (!matches.length) setError(true);
      else if (matches.length === 1) choosePlace(matches[0]);
      else setPlaces(matches);
    } catch {
      setError(true);
    } finally {
      setSearching(false);
    }
  }

  function choosePlace(value) {
    setPlace(value);
    setQuery(value.name);
    setPlaces([]);
  }

  useEffect(() => {
    if (!place) return;
    const controller = new AbortController();
    setLoading(true);
    setForecast(null);
    fetch(`/api/weather?lat=${encodeURIComponent(place.latitude)}&lon=${encodeURIComponent(place.longitude)}&days=${days}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.code || "unavailable");
        return data;
      })
      .then((data) => setForecast(data))
      .catch((requestError) => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [place, days]);

  const rainExpected = useMemo(() => {
    if (!forecast) return false;
    return forecast.daily.precipitation_probability_max.slice(0, 3).some((chance) => chance >= 50) ||
      forecast.daily.precipitation_sum.slice(0, 3).some((amount) => amount >= 1);
  }, [forecast]);

  return (
    <main id="main-content" className="weather-page" tabIndex={-1}>
      <header className="weather-page-hero">
        <div className="wrap weather-page-hero-inner">
          <p className="weather-page-kicker"><CloudSun size={18} aria-hidden="true" />{text.kicker}</p>
          <h1>{text.title}</h1>
          <p>{text.intro}</p>
        </div>
      </header>

      <section className="wrap weather-content" aria-label={text.forecastTitle}>
        <div className="weather-location-card">
          <form className="weather-search" onSubmit={(event) => { event.preventDefault(); searchPlaces(query); }}>
            <div className="weather-search-row">
              <div className="weather-search-field">
                <MapPin size={19} aria-hidden="true" />
                <input id="weather-place" aria-label={text.location} aria-invalid={error === "required"} aria-describedby={error ? "weather-search-error" : undefined} value={query} onChange={(event) => { setQuery(event.target.value); setError(false); }} placeholder={text.locationPlaceholder} maxLength={80} />
              </div>
              <button className="primary-button weather-search-button" type="submit" disabled={searching}>
                <Search size={18} aria-hidden="true" />{searching ? text.searching : text.search}
              </button>
            </div>
          </form>
          {places.length > 0 && (
            <div className="weather-place-results" aria-label={text.chooseLocation}>
              <p>{text.chooseLocation}</p>
              <div>{places.map((item) => (
                <button type="button" key={`${item.id}-${item.latitude}`} onClick={() => choosePlace(item)}>
                  <MapPin size={17} aria-hidden="true" />
                  <span>{item.name}{item.admin1 ? `, ${item.admin1}` : ""}</span>
                </button>
              ))}</div>
            </div>
          )}
          {error && !loading && <p id="weather-search-error" className="weather-error" role="status">{error === "required" ? text.locationRequired : text.error}</p>}
        </div>

        {loading && <p className="weather-loading" role="status">{text.loading}</p>}

        {forecast && place && (
          <>
            <section className="weather-current-card" aria-label={text.current}>
              <div className="weather-current-main">
                <div className="weather-current-icon"><WeatherIcon code={forecast.current.weather_code} size={42} /></div>
                <div><p className="weather-current-place"><MapPin size={16} aria-hidden="true" />{place.name}{place.admin1 ? `, ${place.admin1}` : ""}</p>
                  <h2>{Math.round(forecast.current.temperature_2m)}°</h2>
                  <p>{weatherLabel(forecast.current.weather_code, text)}</p></div>
              </div>
              <div className="weather-current-details">
                <p><Thermometer size={18} aria-hidden="true" /><span>{text.feelsLike}</span><strong>{Math.round(forecast.current.apparent_temperature)}°C</strong></p>
                <p><Droplets size={18} aria-hidden="true" /><span>{text.humidity}</span><strong>{forecast.current.relative_humidity_2m}%</strong></p>
                <p><Wind size={18} aria-hidden="true" /><span>{text.wind}</span><strong>{Math.round(forecast.current.wind_speed_10m)} km/h</strong></p>
              </div>
            </section>

            <section className="weather-forecast-card">
              <div className="weather-section-heading">
                <div><p className="weather-section-kicker">{place.name}</p><h2>{text.forecastTitle}</h2></div>
                <div className="weather-tabs" role="group" aria-label={text.forecastTitle}>
                  {[7, 14].map((count) => <button type="button" key={count} aria-pressed={days === count} onClick={() => setDays(count)}>{count === 7 ? text.week : text.twoWeeks}</button>)}
                </div>
              </div>
              <div className="weather-day-grid">
                {forecast.daily.time.map((date, index) => {
                  const code = forecast.daily.weather_code[index];
                  const chance = forecast.daily.precipitation_probability_max[index];
                  return <article className={`weather-day-card${index === 0 ? " is-today" : ""}`} key={date}>
                    <div className="weather-day-title"><strong>{dayName(date, language, text.today, index)}</strong><time dateTime={date}>{new Intl.DateTimeFormat(language === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short" }).format(new Date(`${date}T12:00:00+06:00`))}</time></div>
                    <div className="weather-day-condition"><WeatherIcon code={code} /><span>{weatherLabel(code, text)}</span></div>
                    <p className="weather-day-temp"><strong>{Math.round(forecast.daily.temperature_2m_max[index])}°</strong><span>{Math.round(forecast.daily.temperature_2m_min[index])}°</span></p>
                    <div className="weather-day-facts"><p><Droplets size={14} aria-hidden="true" />{forecast.daily.precipitation_sum[index]} mm</p><p>{text.rainChance}<strong>{chance ?? 0}%</strong></p><p><Wind size={14} aria-hidden="true" />{Math.round(forecast.daily.wind_speed_10m_max[index])} km/h</p></div>
                  </article>;
                })}
              </div>
              <p className="weather-source">{text.source} <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>
            </section>

            <section className="weather-work-card" aria-labelledby="weather-work-title">
              <div className="weather-work-icon"><Sunrise size={24} aria-hidden="true" /></div>
              <div><h2 id="weather-work-title">{text.workTitle}</h2>
                <p>{rainExpected ? text.rainAdvice : text.dryAdvice}</p>
                <p className="weather-work-note">{text.generalAdvice}</p>
              </div>
            </section>
          </>
        )}
      </section>
    </main>
  );
}
