"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  CloudRain,
  CloudSun,
  FlaskConical,
  Layers,
  Leaf,
  MapPin,
  MessageCircleQuestion,
  Search,
  Sprout,
  Sun,
  X,
} from "lucide-react";
import { memo, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ADVISOR_CROPS,
  ADVISOR_SEASONS,
  ADVISOR_SOILS,
  BANGLADESH_DISTRICTS,
} from "../../../src/data/bangladeshDistricts";
import { findCalendarsForPrediction, findCropCalendars } from "../../../src/data/cropCalendars";
import { findDistrict, searchAdvisorItems } from "../../../src/lib/cropAdvisorGuidance";
import { cropAdvisorInputs } from "../../../src/lib/cropAdvisorInputs";
import { cropPlanLink, planCropName } from "../../../src/lib/cropPlan";
import { copy } from "../../lib/uiCopy";
import { SiteCopy } from "../layout/SiteShell";
import AssistantChat from "./AssistantChat";

const mlFields = Object.entries(cropAdvisorInputs);
const seasonIcons = { rabi: Sun, kharif1: CloudSun, kharif2: CloudRain };

const SearchableSelector = memo(function SearchableSelector({
  id,
  items,
  value,
  onChange,
  isEnglish,
  placeholder,
  emptyLabel,
  clearLabel,
  anyLabel,
  optional = false,
}) {
  const listboxId = useId();
  const containerRef = useRef(null);
  const selected = useMemo(() => items.find((item) => item.id === value) ?? null, [items, value]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const displayLabel = (item) => (isEnglish ? item.en : item.bn);
  const secondaryLabel = (item) => (isEnglish ? item.bn : item.en);
  const filtered = useMemo(() => searchAdvisorItems(items, query), [items, query]);

  useEffect(() => {
    function handleOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function pick(nextId) {
    onChange(nextId);
    setQuery("");
    setOpen(false);
  }

  function handleKeyDown(event) {
    if (!open && (event.key === "ArrowDown" || event.key === "Enter")) {
      setOpen(true);
      setActiveIndex(0);
      return;
    }
    if (!open) return;
    if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (event.key === "Enter" && filtered[activeIndex]) {
      event.preventDefault();
      pick(filtered[activeIndex].id);
    }
  }

  const inputValue = open ? query : (selected ? displayLabel(selected) : "");

  return (
    <div className="advisor-combobox" ref={containerRef}>
      <div className="advisor-combobox-control">
        <Search size={18} className="advisor-combobox-icon" aria-hidden="true" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          className="advisor-combobox-input"
          placeholder={placeholder}
          value={inputValue}
          onFocus={() => {
            setQuery("");
            setOpen(true);
            setActiveIndex(0);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
        />
        {selected ? (
          <button
            type="button"
            className="advisor-combobox-clear"
            aria-label={clearLabel}
            title={clearLabel}
            onClick={() => pick("")}
          >
            <X size={16} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            className="advisor-combobox-toggle"
            aria-label={placeholder}
            tabIndex={-1}
            onClick={() => setOpen((prev) => !prev)}
          >
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {open && (
        <ul id={listboxId} role="listbox" className="advisor-combobox-list">
          {optional && !query.trim() && (
            <li role="option" aria-selected={!value}>
              <button
                type="button"
                className={!value ? "is-selected" : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick("")}
              >
                <span>{anyLabel}</span>
              </button>
            </li>
          )}
          {!filtered.length ? (
            <li className="advisor-combobox-empty">{emptyLabel}</li>
          ) : (
            filtered.map((item, index) => (
              <li key={item.id} role="option" aria-selected={item.id === value}>
                <button
                  type="button"
                  className={[
                    item.id === value ? "is-selected" : "",
                    index === activeIndex ? "is-active" : "",
                  ].filter(Boolean).join(" ") || undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pick(item.id)}
                >
                  <span>{displayLabel(item)}</span>
                  <small>{secondaryLabel(item)}</small>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
});

const GuidanceResultPanel = memo(function GuidanceResultPanel({
  result,
  advisor,
  crops,
  cultivationGuideNav,
  planCropId,
  onAskAboutCrop,
}) {
  const { guidance, verifiedCalendars } = result;
  const { details } = guidance;

  return (
    <div className="advisor-result advisor-guidance-result">
      <p className="advisor-result-badge">{advisor.mainRecommendationBadge}</p>
      <h2 className="advisor-main-crop">{guidance.mainCrop}</h2>
      <p className="advisor-short-explanation">{guidance.shortExplanation}</p>

      {guidance.alternatives?.length > 0 && (
        <div className="advisor-compact-block">
          <h3>{advisor.alternativeTitle}</h3>
          <ul className="advisor-alt-grid">
            {guidance.alternatives.map((alt) => (
              <li key={alt.name} className="advisor-alt-card">
                <strong>{alt.name}</strong>
                <span>{alt.note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="advisor-compact-block">
        <h3>{advisor.nextStepsTitle}</h3>
        <ol className="advisor-next-steps">
          {guidance.nextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>

      <div className="advisor-actions">
        <Link className="control" href={cropPlanLink("/cultivation-guide", planCropId)}>
          {cultivationGuideNav}
        </Link>
        <button
          type="button"
          className="primary-button advisor-ask-btn"
          onClick={() => onAskAboutCrop(guidance.mainCrop)}
        >
          <MessageCircleQuestion size={18} aria-hidden="true" />
          <span>{advisor.askAboutCrop}</span>
        </button>
      </div>

      <details className="advisor-more-details">
        <summary>
          <span>{advisor.expandDetails}</span>
          <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <div className="advisor-details-body">
          <div>
            <h4>{advisor.detailSections.cultivation}</h4>
            <p>{details.cultivation}</p>
          </div>
          <div>
            <h4>{advisor.detailSections.fertilizer}</h4>
            <p>{details.fertilizer}</p>
          </div>
          <div>
            <h4>{advisor.detailSections.water}</h4>
            <p>{details.water}</p>
          </div>
          <div>
            <h4>{advisor.detailSections.plantingTime}</h4>
            <p>{details.plantingTime}</p>
          </div>
          {details.extraNote && (
            <div>
              <h4>{advisor.detailSections.extraNote}</h4>
              <p>{details.extraNote}</p>
            </div>
          )}
          <div>
            <h4>{advisor.detailSections.calendars}</h4>
            {verifiedCalendars.length > 0 ? (
              <ul className="advisor-calendars">
                {verifiedCalendars.map(({ id, crop, region, season, path }) => (
                  <li key={id}>
                    <a href={`https://www.bamis.gov.bd${path}`} target="_blank" rel="noreferrer">
                      {crops.names[crop] ?? crop} · {crops.regions[region]} · {crops.seasons[season]} · BAMIS
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="advisor-calendar-empty">{advisor.noCalendarForSelection}</p>
            )}
          </div>
          <div className="advisor-caution">
            <h4>{advisor.detailSections.caution}</h4>
            <p>{details.caution}</p>
            <p className="advisor-source-note">{advisor.guidanceSourceNote}</p>
          </div>
          <div className="advisor-actions">
            <Link className="control" href={cropPlanLink("/farms", planCropId)}>{advisor.startPlan}</Link>
          </div>
        </div>
      </details>
    </div>
  );
});

const MlResultPanel = memo(function MlResultPanel({
  prediction,
  advisor,
  crops,
  cultivationGuideNav,
  onAskAboutCrop,
}) {
  const cropDisplay = planCropName(advisor, prediction.crop) ?? prediction.crop;
  const calendars = findCalendarsForPrediction(prediction.crop);

  return (
    <div className="advisor-result advisor-guidance-result">
      <p className="advisor-result-badge">{advisor.mlRecommendationBadge}</p>
      <h3 className="advisor-main-crop">{cropDisplay}</h3>
      <p className="advisor-short-explanation">{advisor.mlShortExplanation}</p>

      <div className="advisor-compact-block">
        <h4>{advisor.nextStepsTitle}</h4>
        <ol className="advisor-next-steps">
          {advisor.mlNextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>

      <div className="advisor-actions">
        <Link className="control" href={cropPlanLink("/cultivation-guide", prediction.crop)}>
          {cultivationGuideNav}
        </Link>
        <button
          type="button"
          className="primary-button advisor-ask-btn"
          onClick={() => onAskAboutCrop(cropDisplay)}
        >
          <MessageCircleQuestion size={18} aria-hidden="true" />
          <span>{advisor.askAboutCrop}</span>
        </button>
      </div>

      <details className="advisor-more-details">
        <summary>
          <span>{advisor.expandDetails}</span>
          <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <div className="advisor-details-body">
          <div>
            <h4>{advisor.usedInputs}</h4>
            <dl className="advisor-conditions">
              {mlFields.map(([name]) => (
                <div key={name}>
                  <dt>{advisor.fields[name]}</dt>
                  <dd>{prediction.inputs[name]}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h4>{advisor.detailSections.calendars}</h4>
            {calendars.length > 0 ? (
              <ul className="advisor-calendars">
                {calendars.map(({ id, region, season, path }) => (
                  <li key={id}>
                    <a href={`https://www.bamis.gov.bd${path}`} target="_blank" rel="noreferrer">
                      {crops.regions[region]} · {crops.seasons[season]} · BAMIS
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="advisor-calendar-empty">{advisor.noCalendar}</p>
            )}
          </div>
          <div className="advisor-caution">
            <h4>{advisor.detailSections.caution}</h4>
            <p>{advisor.limitation}</p>
          </div>
          <div className="advisor-actions">
            <Link className="control" href={cropPlanLink("/farms", prediction.crop)}>{advisor.startPlan}</Link>
          </div>
        </div>
      </details>
    </div>
  );
});

export default function CropAdvisor() {
  const site = useContext(SiteCopy);
  const isEnglish = site === copy.en;
  const { advisor, cropAdvisorNav, cultivationGuideNav, crops } = site;
  const stepNums = isEnglish ? ["1", "2", "3", "4"] : ["১", "২", "৩", "৪"];

  const [districtId, setDistrictId] = useState("");
  const [seasonId, setSeasonId] = useState("rabi");
  const [soilType, setSoilType] = useState("loamy");
  const [preferredCropId, setPreferredCropId] = useState("");

  const [guidancePending, setGuidancePending] = useState(false);
  const [guidanceError, setGuidanceError] = useState(null);
  const [guidanceResult, setGuidanceResult] = useState(null);
  const guidanceAbort = useRef(null);
  const guidanceCache = useRef(new Map());

  const [mlOpen, setMlOpen] = useState(false);
  const mlLock = useRef(false);
  const [mlPending, setMlPending] = useState(false);
  const [mlPrediction, setMlPrediction] = useState(null);
  const [mlError, setMlError] = useState(null);

  const [focusedCrop, setFocusedCrop] = useState("");
  const [assistantFocusTrigger, setAssistantFocusTrigger] = useState(0);

  useEffect(() => () => {
    guidanceAbort.current?.abort();
  }, []);

  const previewCalendars = useMemo(() => {
    const district = findDistrict(districtId);
    return district?.calendarRegion ? findCropCalendars(district.calendarRegion, seasonId) : [];
  }, [districtId, seasonId]);

  const handleAskAboutCrop = useCallback((cropName) => {
    setFocusedCrop(cropName);
    setAssistantFocusTrigger((n) => n + 1);
  }, []);

  const submitGuidance = useCallback(async (event) => {
    event.preventDefault();
    if (guidanceAbort.current) return;
    if (!districtId || !seasonId || !soilType) {
      setGuidanceError({ code: "invalid_inputs", verifiedCalendars: [] });
      setGuidanceResult(null);
      return;
    }

    const lang = isEnglish ? "en" : "bn";
    const cacheKey = `${districtId}:${seasonId}:${soilType}:${preferredCropId}:${lang}`;
    const cached = guidanceCache.current.get(cacheKey);
    if (cached) {
      setGuidanceError(null);
      setGuidanceResult(cached);
      setFocusedCrop(cached.guidance.mainCrop);
      return;
    }

    const controller = new AbortController();
    guidanceAbort.current = controller;
    setGuidancePending(true);
    setGuidanceError(null);
    setGuidanceResult(null);

    try {
      const response = await fetch("/api/crop-advisor/guidance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          district: districtId,
          season: seasonId,
          soilType,
          preferredCrop: preferredCropId || null,
          language: lang,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setGuidanceError({
          code: data.error?.code ?? "ai_unavailable",
          verifiedCalendars: Array.isArray(data.verifiedCalendars) ? data.verifiedCalendars : [],
        });
      } else if (data.guidance?.mainCrop) {
        const payload = {
          guidance: data.guidance,
          verifiedCalendars: Array.isArray(data.verifiedCalendars) ? data.verifiedCalendars : [],
        };
        guidanceCache.current.set(cacheKey, payload);
        setGuidanceResult(payload);
        setFocusedCrop(payload.guidance.mainCrop);
      } else {
        setGuidanceError({ code: "ai_unavailable", verifiedCalendars: [] });
      }
    } catch {
      if (!controller.signal.aborted) {
        setGuidanceError({ code: "ai_unavailable", verifiedCalendars: [] });
      }
    } finally {
      if (guidanceAbort.current === controller) guidanceAbort.current = null;
      if (!controller.signal.aborted) setGuidancePending(false);
    }
  }, [districtId, seasonId, soilType, preferredCropId, isEnglish]);

  const submitMlModel = useCallback(async (event) => {
    event.preventDefault();
    if (mlLock.current) return;
    mlLock.current = true;
    setMlPending(true);
    setMlPrediction(null);
    setMlError(null);

    try {
      const form = new FormData(event.currentTarget);
      const inputs = Object.fromEntries(mlFields.map(([name]) => {
        const value = form.get(name);
        const input = event.currentTarget.elements.namedItem(name);
        return [name, input.validity.badInput ? "invalid" : value ? Number(value) : null];
      }));
      const response = await fetch("/api/crop-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inputs),
      });
      const data = await response.json();
      if (!response.ok) {
        setMlError(data.error ?? { code: "prediction_unavailable" });
      } else if (typeof data.prediction?.crop === "string") {
        setMlPrediction({ crop: data.prediction.crop, inputs });
        setFocusedCrop(planCropName(advisor, data.prediction.crop) ?? data.prediction.crop);
      } else {
        setMlError({ code: "prediction_unavailable" });
      }
    } catch {
      setMlError({ code: "prediction_unavailable" });
    } finally {
      mlLock.current = false;
      setMlPending(false);
    }
  }, [advisor]);

  const planCropId = preferredCropId || mlPrediction?.crop || "";

  const advisorContext = useMemo(() => ({
    district: districtId || undefined,
    season: seasonId || undefined,
    soilType: soilType || undefined,
    preferredCrop: preferredCropId || undefined,
    focusedCrop: focusedCrop || undefined,
    mainCrop: guidanceResult?.guidance?.mainCrop || undefined,
    shortExplanation: guidanceResult?.guidance?.shortExplanation || undefined,
    alternatives: guidanceResult?.guidance?.alternatives?.map((item) => item.name) || undefined,
    mlCrop: mlPrediction?.crop || undefined,
  }), [districtId, seasonId, soilType, preferredCropId, focusedCrop, guidanceResult, mlPrediction]);

  return (
    <>
      <section className="advisor-hero" aria-labelledby="advisor-title">
        <div className="wrap advisor-hero-inner">
          <div className="advisor-hero-copy">
            <p className="advisor-pill">
              <Leaf size={15} aria-hidden="true" />
              <span>{cropAdvisorNav}</span>
            </p>
            <h1 id="advisor-title">{advisor.welcome}</h1>
            <p className="advisor-hero-intro">{advisor.intro}</p>
          </div>
          <div className="advisor-hero-art" aria-hidden="true">
            <svg viewBox="0 0 180 120" className="advisor-sprout-svg" fill="none">
              <ellipse cx="90" cy="102" rx="64" ry="13" fill="currentColor" opacity="0.18" />
              <path d="M52 104c14-11 62-11 76 0H52Z" fill="#8C5A34" />
              <path d="M90 98V52" stroke="#16865A" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M90 66c-17-2-28-14-31-28 16-2 29 9 31 28Z" fill="#52B75B" />
              <path d="M90 56c17-3 30-15 33-31-17-2-30 11-33 31Z" fill="#2FA34B" />
              <path d="M40 44l-8-8M48 34l-3-10M136 42l8-7" stroke="#16865A" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
            </svg>
          </div>
        </div>
      </section>

      <section className="wrap advisor-content">
        <div className="advisor-flow-card">
          <form noValidate onSubmit={submitGuidance} className="advisor-steps-form">
            {/* Step 1: District */}
            <div className="advisor-step-row">
              <div className="advisor-step-meta">
                <span className="advisor-step-num" aria-hidden="true">{stepNums[0]}</span>
                <span className="advisor-step-icon" aria-hidden="true"><MapPin size={20} /></span>
                <div>
                  <label htmlFor="advisor-district" className="advisor-step-title">{advisor.steps.districtTitle}</label>
                  <p className="advisor-step-hint">{advisor.steps.districtHint}</p>
                </div>
              </div>
              <div className="advisor-step-input">
                <SearchableSelector
                  id="advisor-district"
                  items={BANGLADESH_DISTRICTS}
                  value={districtId}
                  onChange={(next) => {
                    setDistrictId(next);
                    setGuidanceError(null);
                  }}
                  isEnglish={isEnglish}
                  placeholder={advisor.steps.districtPlaceholder}
                  emptyLabel={advisor.steps.districtEmpty}
                  clearLabel={advisor.steps.clearSelection}
                />
              </div>
            </div>

            {/* Step 2: Season */}
            <div className="advisor-step-row">
              <div className="advisor-step-meta">
                <span className="advisor-step-num" aria-hidden="true">{stepNums[1]}</span>
                <span className="advisor-step-icon" aria-hidden="true"><Calendar size={20} /></span>
                <div>
                  <span id="advisor-season-label" className="advisor-step-title">{advisor.steps.seasonTitle}</span>
                  <p className="advisor-step-hint">{advisor.steps.seasonHint}</p>
                </div>
              </div>
              <div className="advisor-step-input advisor-season-grid" role="radiogroup" aria-labelledby="advisor-season-label">
                {ADVISOR_SEASONS.map((season) => {
                  const Icon = seasonIcons[season.id];
                  const active = seasonId === season.id;
                  return (
                    <label key={season.id} className={active ? "advisor-season-option is-checked" : "advisor-season-option"}>
                      <input
                        type="radio"
                        name="season"
                        value={season.id}
                        checked={active}
                        onChange={() => {
                          setSeasonId(season.id);
                          setGuidanceError(null);
                        }}
                      />
                      <Icon size={22} aria-hidden="true" />
                      <strong>{isEnglish ? season.en : season.bn}</strong>
                      <span>{isEnglish ? season.enSub : season.bnSub}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Soil Type */}
            <div className="advisor-step-row">
              <div className="advisor-step-meta">
                <span className="advisor-step-num" aria-hidden="true">{stepNums[2]}</span>
                <span className="advisor-step-icon" aria-hidden="true"><Layers size={20} /></span>
                <div>
                  <span id="advisor-soil-label" className="advisor-step-title">{advisor.steps.soilTitle}</span>
                  <p className="advisor-step-hint">{advisor.steps.soilHint}</p>
                </div>
              </div>
              <div className="advisor-step-input advisor-soil-grid" role="radiogroup" aria-labelledby="advisor-soil-label">
                {ADVISOR_SOILS.map((soil) => {
                  const active = soilType === soil.id;
                  return (
                    <label key={soil.id} className={active ? "advisor-soil-option is-checked" : "advisor-soil-option"}>
                      <input
                        type="radio"
                        name="soilType"
                        value={soil.id}
                        checked={active}
                        onChange={() => {
                          setSoilType(soil.id);
                          setGuidanceError(null);
                        }}
                      />
                      <span className="advisor-radio-dot" aria-hidden="true" />
                      <span>{isEnglish ? soil.en : soil.bn}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Optional Preferred Crop */}
            <div className="advisor-step-row">
              <div className="advisor-step-meta">
                <span className="advisor-step-num" aria-hidden="true">{stepNums[3]}</span>
                <span className="advisor-step-icon" aria-hidden="true"><Sprout size={20} /></span>
                <div>
                  <label htmlFor="advisor-crop" className="advisor-step-title">{advisor.steps.cropTitle}</label>
                  <p className="advisor-step-hint">{advisor.steps.cropHint}</p>
                </div>
              </div>
              <div className="advisor-step-input">
                <SearchableSelector
                  id="advisor-crop"
                  items={ADVISOR_CROPS}
                  value={preferredCropId}
                  onChange={setPreferredCropId}
                  isEnglish={isEnglish}
                  placeholder={advisor.steps.cropPlaceholder}
                  emptyLabel={advisor.steps.cropEmpty}
                  clearLabel={advisor.steps.clearSelection}
                  anyLabel={advisor.steps.cropAny}
                  optional
                />
              </div>
            </div>

            {/* Action bar */}
            <div className="advisor-flow-actions">
              <button
                type="button"
                className="advisor-soil-test-toggle"
                aria-expanded={mlOpen}
                onClick={() => setMlOpen((prev) => !prev)}
              >
                <FlaskConical size={18} aria-hidden="true" />
                <span>{advisor.openReport}</span>
                <ChevronDown size={17} className={mlOpen ? "is-rotated" : undefined} aria-hidden="true" />
              </button>

              <button className="primary-button advisor-submit-btn" type="submit" disabled={guidancePending}>
                <Sprout size={19} aria-hidden="true" />
                <span>{guidancePending ? advisor.loadingGuidance : advisor.submitGuidance}</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </form>

          {/* Immediate loading card (shows verified calendars immediately if available) */}
          {guidancePending && (
            <div className="advisor-result advisor-loading-card" role="status" aria-live="polite">
              <p className="assistant-wait">{advisor.loadingGuidance}</p>
              {previewCalendars.length > 0 && (
                <div className="advisor-compact-block">
                  <h3>{advisor.verifiedGuidance}</h3>
                  <ul className="advisor-calendars">
                    {previewCalendars.map(({ id, crop, region, season, path }) => (
                      <li key={id}>
                        <a href={`https://www.bamis.gov.bd${path}`} target="_blank" rel="noreferrer">
                          {crops.names[crop] ?? crop} · {crops.regions[region]} · {crops.seasons[season]} · BAMIS
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Error state */}
          {guidanceError && (
            <div className="advisor-result advisor-result-alert" role="alert">
              <p>{advisor.guidanceErrors[guidanceError.code] ?? advisor.guidanceErrors.ai_unavailable}</p>
              {guidanceError.verifiedCalendars?.length > 0 && (
                <>
                  <h3>{advisor.verifiedGuidance}</h3>
                  <ul className="advisor-calendars">
                    {guidanceError.verifiedCalendars.map(({ id, crop, region, season, path }) => (
                      <li key={id}>
                        <a href={`https://www.bamis.gov.bd${path}`} target="_blank" rel="noreferrer">
                          {crops.names[crop] ?? crop} · {crops.regions[region]} · {crops.seasons[season]} · BAMIS
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p className="mt-2">
                {advisor.fallback}{" "}
                <Link className="underline" href="/cultivation-guide">{cultivationGuideNav}</Link>
              </p>
            </div>
          )}

          {/* Simplified AI guidance result */}
          <div aria-live="polite">
            {guidanceResult && (
              <GuidanceResultPanel
                result={guidanceResult}
                advisor={advisor}
                crops={crops}
                cultivationGuideNav={cultivationGuideNav}
                planCropId={planCropId}
                onAskAboutCrop={handleAskAboutCrop}
              />
            )}
          </div>

          {/* Separate Optional 7-input Soil-Test ML Model Panel */}
          {mlOpen && (
            <section className="advisor-ml-panel" aria-labelledby="advisor-ml-title">
              <h2 id="advisor-ml-title" className="advisor-ml-heading">{advisor.openReport}</h2>
              <p id="advisor-measurements" className="advisor-ml-intro">{advisor.measurements}</p>
              <form
                noValidate
                onSubmit={submitMlModel}
                aria-describedby="advisor-measurements"
                onChange={() => { setMlPrediction(null); setMlError(null); }}
              >
                <fieldset className="advisor-fields" disabled={mlPending}>
                  {mlFields.map(([name, [min, max]]) => {
                    const fieldError = mlError?.fields?.[name];
                    const message = advisor.fieldErrors[fieldError];
                    return (
                      <div key={name}>
                        <label htmlFor={`advisor-${name}`}>{advisor.fields[name]}</label>
                        <input
                          id={`advisor-${name}`}
                          className="control w-full"
                          name={name}
                          type="number"
                          inputMode="decimal"
                          step="any"
                          min={min}
                          max={max}
                          required
                          aria-invalid={Boolean(message) || undefined}
                          aria-describedby={message ? `advisor-${name}-error` : undefined}
                        />
                        {message && (
                          <p id={`advisor-${name}-error`}>
                            {message} {fieldError === "range" && `(${min}–${max})`}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </fieldset>
                <button className="primary-button" type="submit" disabled={mlPending}>
                  {mlPending ? advisor.loading : advisor.submit}
                </button>
              </form>

              {mlError && (
                <div className="advisor-result" role="alert">
                  <p>{advisor.errors[mlError.code] ?? advisor.errors.prediction_unavailable}</p>
                  <p>{advisor.fallback} <Link className="underline" href="/cultivation-guide">{cultivationGuideNav}</Link></p>
                </div>
              )}

              <div aria-live="polite">
                {mlPrediction && (
                  <MlResultPanel
                    prediction={mlPrediction}
                    advisor={advisor}
                    crops={crops}
                    cultivationGuideNav={cultivationGuideNav}
                    onAskAboutCrop={handleAskAboutCrop}
                  />
                )}
              </div>
            </section>
          )}
        </div>

        <AssistantChat
          embedded
          advisorContext={advisorContext}
          hasResult={Boolean(guidanceResult || mlPrediction)}
          focusTrigger={assistantFocusTrigger}
        />
      </section>
    </>
  );
}
