import "server-only";

let active = 0;
let windowStart = 0;
let requests = 0;

export async function callGeminiJson({
  systemInstruction,
  contents,
  schema,
  maxOutputTokens = 1400,
  signal,
  timeoutMs = 25000,
}) {
  const key = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim().replace(/^models\//, "");
  if (!key || !model || !/^[\w.-]+$/.test(model)) {
    return { ok: false, code: "unconfigured", status: 503 };
  }

  const now = Date.now();
  if (now - windowStart >= 60_000) {
    windowStart = now;
    requests = 0;
  }
  if (active >= 3 || requests >= 20) {
    return { ok: false, code: "busy", status: 429 };
  }

  active += 1;
  requests += 1;
  try {
    const abortSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
      : AbortSignal.timeout(timeoutMs);

    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      cache: "no-store",
      signal: abortSignal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: schema,
          maxOutputTokens,
        },
      }),
    });

    if (upstream.status === 429) return { ok: false, code: "busy", status: 429 };
    if (!upstream.ok) return { ok: false, code: "unavailable", status: 502 };

    const data = await upstream.json();
    const candidate = data.candidates?.[0];
    if (candidate?.finishReason && candidate.finishReason !== "STOP") {
      return { ok: false, code: "unavailable", status: 502 };
    }
    const raw = candidate?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false, code: "unavailable", status: 502 };
  } finally {
    active -= 1;
  }
}
