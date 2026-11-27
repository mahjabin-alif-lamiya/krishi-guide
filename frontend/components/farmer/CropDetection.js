"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Camera,
  Check,
  Info,
  ScanSearch,
  Sprout,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useContext, useEffect, useRef, useState } from "react";
import { imageTypes, maxImageBytes } from "../../../src/lib/cropDetectionUpload";
import { cropPlanLink } from "../../../src/lib/cropPlan";
import { SiteCopy } from "../layout/SiteShell";

export default function CropDetection() {
  const { cropDetection, cultivationGuideNav, advisor, sections } = useContext(SiteCopy);
  const detectSection = sections.detect;
  const input = useRef(null);
  const inFlight = useRef(null);
  const [selection, setSelection] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [crop, setCrop] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    return () => {
      if (selection) URL.revokeObjectURL(selection.url);
    };
  }, [selection]);

  useEffect(() => () => inFlight.current?.abort(), []);

  function select(file) {
    setError(null);
    setCrop(null);
    setSelection(null);
    if (!file) return;
    if (!imageTypes.includes(file.type)) setError("unsupported_image");
    else if (file.size > maxImageBytes) setError("image_too_large");
    else if (!file.size) setError("invalid_image");
    else {
      setSelection({ file, url: URL.createObjectURL(file) });
      return;
    }
    if (input.current) input.current.value = "";
  }

  function clearSelection() {
    if (input.current) input.current.value = "";
    select(null);
    input.current?.focus();
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    if (pending) return;
    const file = event.dataTransfer?.files?.[0];
    if (file) select(file);
  }

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current || !selection) return;
    const controller = new AbortController();
    inFlight.current = controller;
    setPending(true);
    setError(null);
    setCrop(null);
    try {
      const response = await fetch("/api/crop-detection", {
        method: "POST",
        body: selection.file,
        signal: controller.signal,
      });
      const data = await response.json();
      if (response.ok && data.prediction?.crop) setCrop(data.prediction.crop);
      else setError(data.error?.code ?? "prediction_unavailable");
    } catch {
      if (!controller.signal.aborted) setError("prediction_unavailable");
    } finally {
      inFlight.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <>
      <section className="showcase showcase-illustrated showcase-flip detect-hero" aria-labelledby="detection-title">
        <div className="wrap showcase-grid">
          <div className="showcase-copy">
            <p className="showcase-kicker">
              <Camera size={16} aria-hidden="true" />
              <span>{detectSection.kicker}</span>
            </p>
            <h1 id="detection-title" className="detect-hero-title">{detectSection.title}</h1>
            <p className="showcase-body">{detectSection.body}</p>
            <ul className="showcase-points">
              {detectSection.points.map((point) => (
                <li key={point}>
                  <Check aria-hidden="true" size={18} strokeWidth={3} />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="detect-hero-art-wrap">
            <Image
              className="showcase-art detect-hero-art"
              src="/images/crop-detection-photo.webp"
              alt=""
              width={960}
              height={768}
              unoptimized
              priority
            />
          </div>
        </div>
      </section>

      <section className="wrap detect-content">
        <div className="detect-card">
          <form onSubmit={submit} aria-busy={pending} className="detect-form">
            <div className="detect-card-head">
              <div>
                <h2 className="detect-card-title">{cropDetection.choose}</h2>
                <p id="photo-format" className="detect-card-sub">{cropDetection.formats}</p>
              </div>
              <div className="detect-supported">
                <span>{cropDetection.supportedTitle}</span>
                <ul>
                  {cropDetection.supportedCrops.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </div>
            </div>

            <label
              htmlFor="crop-photo"
              className={dragging ? "detect-dropzone is-dragging" : "detect-dropzone"}
              onDragOver={(event) => {
                event.preventDefault();
                if (!pending) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              <input
                className="detect-file-input"
                id="crop-photo"
                ref={input}
                type="file"
                accept={imageTypes.join(",")}
                aria-describedby="photo-format"
                onChange={(event) => select(event.currentTarget.files[0])}
                disabled={pending}
              />
              <span className="detect-dropzone-icon" aria-hidden="true">
                <UploadCloud size={28} />
              </span>
              <strong>{cropDetection.dropPrompt}</strong>
              <span className="detect-dropzone-hint">{cropDetection.formats}</span>
            </label>

            {selection && (
              <div className="detect-preview-box">
                <Image
                  src={selection.url}
                  alt={cropDetection.preview}
                  width={480}
                  height={320}
                  unoptimized
                  className="detect-preview-img"
                  onError={() => setError("invalid_image")}
                />
                <div className="detect-preview-meta">
                  <p className="detect-file-name">{selection.file.name}</p>
                  <div className="detect-preview-actions">
                    <button className="control" type="button" disabled={pending} onClick={clearSelection}>
                      <Trash2 size={16} aria-hidden="true" />
                      <span>{cropDetection.remove}</span>
                    </button>
                    <button
                      className="primary-button detect-submit-btn"
                      type="submit"
                      disabled={pending || error === "invalid_image"}
                    >
                      <ScanSearch size={18} aria-hidden="true" />
                      <span>{pending ? cropDetection.loading : cropDetection.submit}</span>
                      <ArrowRight size={17} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!selection && (
              <div className="detect-submit-row">
                <button className="primary-button detect-submit-btn" type="submit" disabled>
                  <ScanSearch size={18} aria-hidden="true" />
                  <span>{cropDetection.submit}</span>
                </button>
              </div>
            )}

            {pending && (
              <p className="assistant-wait" role="status">{cropDetection.loading}</p>
            )}

            {error && (
              <div className="advisor-result detect-alert" role="alert">
                <p>{cropDetection.errors[error] ?? cropDetection.errors.prediction_unavailable}</p>
              </div>
            )}

            <div aria-live="polite">
              {crop && (
                <div className="advisor-result detect-result-card">
                  <p className="advisor-result-badge">{cropDetection.result}</p>
                  <h3 className="advisor-main-crop">{advisor.crops[crop] ?? crop}</h3>
                  <p className="detect-limit">
                    <Info size={16} aria-hidden="true" />
                    <span>{cropDetection.limit}</span>
                  </p>
                  <div className="advisor-actions">
                    <Link className="control" href={cropPlanLink("/cultivation-guide", crop)}>
                      {cultivationGuideNav}
                    </Link>
                    <Link className="control" href={cropPlanLink("/farms", crop)}>
                      <Sprout size={16} aria-hidden="true" />
                      <span>{advisor.startPlan}</span>
                    </Link>
                    <Link className="primary-button detect-ask-link" href="/assistant">
                      <Bot size={17} aria-hidden="true" />
                      <span>{cropDetection.askAssistant}</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
