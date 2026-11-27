"use client";

import Link from "next/link";
import Image from "next/image";
import { Bot, Camera, Droplets, ImagePlus, Leaf, Mic, Package, Send, Sparkles, Sprout, Square, Trash2, Volume2, X } from "lucide-react";
import { memo, useContext, useEffect, useRef, useState } from "react";
import { assistantCopy } from "../../lib/assistantCopy";
import { copy } from "../../lib/uiCopy";
import { imageTypes, maxImageBytes } from "../../../src/lib/cropDetectionUpload";
import { SiteCopy } from "../layout/SiteShell";

const chipIcons = [Sprout, Leaf, Package, Droplets, Leaf];

const AssistantChat = memo(function AssistantChat({
  embedded = false,
  advisorContext = null,
  hasResult = false,
  focusTrigger = 0,
}) {
  const site = useContext(SiteCopy);
  const text = site === copy.en ? assistantCopy.en : assistantCopy.bn;
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [photoSelection, setPhotoSelection] = useState(null);
  const [photoPending, setPhotoPending] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [recording, setRecording] = useState(false);
  const [speaking, setSpeaking] = useState(null);
  const request = useRef(null);
  const recognition = useRef(null);
  const speech = useRef(null);
  const latest = useRef(null);
  const composer = useRef(null);
  const container = useRef(null);
  const photoInput = useRef(null);
  const photoRequest = useRef(null);

  useEffect(() => {
    return () => {
      if (photoSelection) URL.revokeObjectURL(photoSelection.url);
    };
  }, [photoSelection]);

  useEffect(() => () => {
    request.current?.abort();
    photoRequest.current?.abort();
    const mic = recognition.current;
    recognition.current = null;
    mic?.abort();
    if (speech.current) window.speechSynthesis.cancel();
    speech.current = null;
  }, []);

  useEffect(() => {
    if (messages.length) latest.current?.scrollIntoView({ block: "nearest" });
  }, [messages, pending, error]);

  useEffect(() => {
    if (!focusTrigger) return;
    container.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    composer.current?.focus({ preventScroll: true });
  }, [focusTrigger]);

  async function respond(history) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError("");
    try {
      const payload = {
        messages: history.filter(({ unanswered, kind }) => !unanswered && kind !== "crop-detection")
          .slice(-11).map(({ role, text }) => ({ role, text })),
      };
      if (advisorContext) payload.context = advisorContext;
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await response.json();
      if (response.ok) {
        setMessages([...history, {
          role: "assistant",
          text: data.answer,
          language: data.language,
          shortcut: data.shortcut,
        }]);
      } else {
        setError(data.code || "unavailable");
      }
    } catch {
      if (!controller.signal.aborted) setError("unavailable");
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  function send(value) {
    const question = value.trim();
    if (!question || request.current || recognition.current || photoPending) return;
    const history = messages.at(-1)?.role === "user"
      ? messages.map((message, index) => index === messages.length - 1 ? { ...message, unanswered: true } : message)
      : messages;
    const next = [...history, { role: "user", text: question }];
    setMessages(next);
    setDraft("");
    respond(next);
  }

  function selectPhoto(file) {
    if (!file) return;
    setPhotoError("");
    setPhotoSelection(null);
    if (!imageTypes.includes(file.type)) setPhotoError("unsupported_image");
    else if (file.size > maxImageBytes) setPhotoError("image_too_large");
    else if (!file.size) setPhotoError("invalid_image");
    else setPhotoSelection({ file, url: URL.createObjectURL(file) });
  }

  function removePhoto() {
    setPhotoSelection(null);
    setPhotoError("");
    if (photoInput.current) photoInput.current.value = "";
  }

  async function detectSelectedPhoto() {
    if (!photoSelection || photoRequest.current || request.current || photoPending) return;
    const controller = new AbortController();
    photoRequest.current = controller;
    setPhotoPending(true);
    setPhotoError("");
    try {
      const response = await fetch("/api/crop-detection", {
        method: "POST",
        body: photoSelection.file,
        signal: controller.signal,
      });
      const data = await response.json();
      const crop = response.ok ? data.prediction?.crop : null;
      if (crop) {
        const cropName = site.advisor.crops[crop] ?? crop;
        setMessages((previous) => [...previous, {
          role: "assistant",
          kind: "crop-detection",
          crop,
          text: `${site.cropDetection.result}: ${cropName}`,
          language: site === copy.en ? "en" : "bn",
          shortcut: "detection",
        }]);
        setPhotoSelection(null);
        if (photoInput.current) photoInput.current.value = "";
      } else {
        setPhotoError(data.error?.code ?? "prediction_unavailable");
      }
    } catch {
      if (!controller.signal.aborted) setPhotoError("prediction_unavailable");
    } finally {
      photoRequest.current = null;
      if (!controller.signal.aborted) setPhotoPending(false);
    }
  }

  function toggleMicrophone() {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    setVoiceError("");
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError("unsupported");
      return;
    }
    const mic = new Recognition();
    mic.lang = document.documentElement.lang === "bn" ? "bn-BD" : "en-US";
    mic.onresult = (event) => {
      if (recognition.current !== mic) return;
      const transcript = event.results[event.resultIndex]?.[0]?.transcript?.trim();
      if (transcript) {
        setDraft((previous) => [previous, transcript].filter(Boolean).join(" ").slice(0, 600));
        composer.current?.focus();
      }
    };
    mic.onerror = (event) => {
      if (recognition.current !== mic) return;
      setVoiceError(["not-allowed", "service-not-allowed"].includes(event.error) ? "denied" : "voiceFailed");
    };
    mic.onend = () => {
      if (recognition.current !== mic) return;
      recognition.current = null;
      setRecording(false);
    };
    try {
      recognition.current = mic;
      mic.start();
      setRecording(true);
    } catch {
      recognition.current = null;
      setVoiceError("voiceFailed");
    }
  }

  function stopSpeaking() {
    if (speech.current) window.speechSynthesis.cancel();
    speech.current = null;
    setSpeaking(null);
  }

  function listen(message, index) {
    stopSpeaking();
    setVoiceError("");
    const synth = window.speechSynthesis;
    const voice = synth?.getVoices().find(({ lang }) => lang.toLowerCase().split("-")[0] === message.language);
    if (!voice || !window.SpeechSynthesisUtterance) {
      setVoiceError("playback");
      return;
    }
    const spoken = message.text.replace(/https?:\/\/\S+/gi, "").replace(/[*#_`]/g, "");
    if (!spoken.trim()) return;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = () => { if (speech.current === utterance) { speech.current = null; setSpeaking(null); } };
    utterance.onerror = () => {
      if (speech.current === utterance) {
        speech.current = null;
        setSpeaking(null);
        setVoiceError("playback");
      }
    };
    speech.current = utterance;
    setSpeaking(index);
    synth.speak(utterance);
  }

  function clear() {
    if (!window.confirm(text.confirm)) return;
    stopSpeaking();
    setMessages([]);
    setDraft("");
    removePhoto();
    setError("");
    setVoiceError("");
    composer.current?.focus();
  }

  const promptSuggestions = embedded
    ? (hasResult ? text.advisorResultSuggestions : text.advisorSuggestions)
    : text.suggestions;

  const chipTints = ["mint", "sky", "amber", "violet", "cyan"];
  const messageLog = (
    <div className={embedded ? "assistant-history advisor-ai-history" : "assistant-history assistant-stream"} role="log" aria-label={site.aiAssistantNav}>
      {!embedded && !messages.length && (
        <div className="assistant-welcome-center">
          <h2>{text.welcome}</h2>
          <p className="assistant-welcome-sub">{text.lead}</p>
          <p className="assistant-prompts-caption">{text.embeddedPromptTitle}</p>
          <ul className="assistant-prompt-grid">
            {promptSuggestions.map((question, index) => {
              const Icon = chipIcons[index % chipIcons.length];
              const tint = chipTints[index % chipTints.length];
              return (
                <li key={question}>
                  <button
                    className={`assistant-prompt-card tint-${tint}`}
                    type="button"
                    disabled={pending || recording || photoPending || Boolean(photoSelection)}
                    onClick={() => send(question)}
                  >
                    <span className="assistant-prompt-icon" aria-hidden="true">
                      <Icon size={17} />
                    </span>
                    <span>{question}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {messages.map((message, index) => (
        <div key={index} className="assistant-message-row" data-role={message.role}>
          {!embedded && message.role === "assistant" && (
            <span className="assistant-avatar" aria-hidden="true">
              {message.kind === "crop-detection" ? <Camera size={16} /> : <Sparkles size={16} />}
            </span>
          )}
          <div className="assistant-message" data-role={message.role} lang={message.language}>
            <p>{message.kind === "crop-detection"
              ? <>{site.cropDetection.result}: <strong>{site.advisor.crops[message.crop] ?? message.crop}</strong></>
              : message.text}</p>
            {message.kind === "crop-detection" && <small className="assistant-photo-note">{site.cropDetection.limit}</small>}
            {message.role === "assistant" && (
              <div className="assistant-message-actions">
                <button className="control" type="button" onClick={() => speaking === index ? stopSpeaking() : listen(message, index)}>
                  {speaking === index ? <Square size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
                  {speaking === index ? text.stop : text.listen}
                </button>
                {!embedded && message.shortcut === "advisor" && <Link href="/crop-advisor">{text.advisor}</Link>}
                {message.shortcut === "detection" && <Link href="/crop-detection">{text.detection}</Link>}
              </div>
            )}
          </div>
        </div>
      ))}
      {pending && (
        <div className="assistant-message-row" data-role="assistant">
          {!embedded && (
            <span className="assistant-avatar is-pulsing" aria-hidden="true">
              <Sparkles size={16} />
            </span>
          )}
          <p className="assistant-wait" role="status">{text.waiting}</p>
        </div>
      )}
      {error && (
        <div className="assistant-error" role="alert">
          <p>{text[error] || text.unavailable}</p>
          {["busy", "unavailable"].includes(error) && (
            <button className="control" type="button" onClick={() => respond(messages)}>{text.retry}</button>
          )}
        </div>
      )}
      <div ref={latest} />
    </div>
  );

  if (embedded) {
    return (
      <section id="crop-advisor-assistant" ref={container} className="advisor-ai-card" aria-labelledby="advisor-ai-title">
        <div className="advisor-ai-header">
          <div className="advisor-ai-badge" aria-hidden="true">
            <Bot size={24} />
          </div>
          <div className="advisor-ai-title-wrap">
            <h2 id="advisor-ai-title">{text.embeddedTitle}</h2>
            <p>{text.embeddedLead}</p>
          </div>
          {(messages.length > 0 || draft) && (
            <button className="control" type="button" disabled={pending || recording} onClick={clear}
              aria-label={text.clear} title={text.clear}>
              <Trash2 size={17} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="advisor-ai-body">
          <p className="advisor-ai-prompts-label">{text.embeddedPromptTitle}</p>
          <ul className="advisor-ai-chips">
            {promptSuggestions.map((question, index) => {
              const Icon = chipIcons[index % chipIcons.length];
              return (
                <li key={question}>
                  <button className="advisor-ai-chip" type="button" disabled={pending || recording} onClick={() => send(question)}>
                    <Icon size={15} aria-hidden="true" />
                    <span>{question}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {(messages.length > 0 || pending || error) && messageLog}

          <form className="advisor-ai-compose" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
            <div className="advisor-ai-input-wrap">
              <button
                className="advisor-ai-mic-inline"
                type="button"
                disabled={pending}
                onClick={toggleMicrophone}
                aria-pressed={recording}
                aria-label={recording ? text.stopMic : text.mic}
                title={recording ? text.stopMic : text.mic}
              >
                {recording ? <Square size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
              </button>
              <input
                ref={composer}
                type="text"
                className="advisor-ai-input"
                aria-label={text.embeddedInput}
                placeholder={text.embeddedInput}
                maxLength={600}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
            </div>
            <button
              className="primary-button advisor-ai-send"
              type="submit"
              disabled={pending || recording || !draft.trim()}
              aria-label={text.send}
              title={text.send}
            >
              <Send size={18} aria-hidden="true" />
            </button>
            {recording && <p className="assistant-voice-status" role="status">{text.recording}</p>}
            {voiceError && <p className="assistant-voice-status" role="alert">{text[voiceError]}</p>}
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="wrap assistant-page">
      <div className="assistant-chat assistant-shell-card">
        <div className="assistant-topbar">
          <div className="assistant-topbar-brand">
            <div>
              <h1>{site.aiAssistantNav}</h1>
              <p>{text.embeddedLead}</p>
            </div>
          </div>
          {(messages.length > 0 || draft) && (
            <button className="control assistant-clear-btn" type="button" disabled={pending || photoPending || recording} onClick={clear}
              aria-label={text.clear} title={text.clear}>
              <Trash2 size={16} aria-hidden="true" />
              <span>{text.clear}</span>
            </button>
          )}
        </div>

        {messageLog}

        <div className="assistant-compose-dock">
          {photoSelection && <div className="assistant-attachment-preview">
            <Image src={photoSelection.url} alt={site.cropDetection.preview} width={72} height={56} unoptimized />
            <span><strong>{text.photoReadyTitle}</strong><small>{photoSelection.file.name}</small></span>
            <button className="assistant-remove-photo" type="button" disabled={photoPending} onClick={removePhoto}
              aria-label={site.cropDetection.remove} title={site.cropDetection.remove}>
              <X size={17} aria-hidden="true" />
            </button>
          </div>}
          {photoError && <p className="assistant-photo-error" role="alert">
            {site.cropDetection.errors[photoError] ?? site.cropDetection.errors.prediction_unavailable}
          </p>}
          {photoPending && <p className="assistant-voice-status" role="status">{site.cropDetection.loading}</p>}
          <form className="assistant-composer-pill" onSubmit={(event) => {
            event.preventDefault();
            photoSelection ? detectSelectedPhoto() : send(draft);
          }}>
            <input
              ref={photoInput}
              className="assistant-photo-input"
              type="file"
              accept={imageTypes.join(",")}
              aria-label={site.cropDetection.choose}
              onChange={(event) => {
                selectPhoto(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }}
            />
            <button
              className="advisor-ai-mic-inline assistant-mic-btn"
              type="button"
              disabled={pending || photoPending}
              onClick={toggleMicrophone}
              aria-pressed={recording}
              aria-label={recording ? text.stopMic : text.mic}
              title={recording ? text.stopMic : text.mic}
            >
              {recording ? <Square size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
            </button>
            <textarea
              ref={composer}
              className="advisor-ai-input assistant-textarea"
              aria-label={text.input}
              placeholder={text.embeddedInput}
              rows={1}
              maxLength={600}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  photoSelection ? detectSelectedPhoto() : send(draft);
                }
              }}
              disabled={photoPending}
            />
            <button
              className="assistant-photo-button"
              type="button"
              disabled={pending || photoPending || recording}
              onClick={() => photoInput.current?.click()}
              aria-label={site.cropDetection.choose}
              title={site.cropDetection.choose}
            >
              <ImagePlus size={19} aria-hidden="true" />
            </button>
            <button
              className="primary-button assistant-send-pill"
              type="submit"
              disabled={pending || photoPending || recording || (!draft.trim() && !photoSelection)}
              aria-label={photoSelection ? site.cropDetection.submit : text.send}
              title={photoSelection ? site.cropDetection.submit : text.send}
            >
              {photoSelection ? <Camera size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
            </button>
          </form>
          {recording && <p className="assistant-voice-status" role="status">{text.recording}</p>}
          {voiceError && <p className="assistant-voice-status" role="alert">{text[voiceError]}</p>}
        </div>
      </div>

    </section>
  );
});

export default AssistantChat;
