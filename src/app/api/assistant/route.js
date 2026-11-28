import { buildAssistantContextText } from "../../../lib/cropAdvisorGuidance";
import { callGeminiJson } from "../../../lib/gemini";

export const runtime = "nodejs";

const instruction = `You are Krishi Guide's patient farming assistant for Bangladesh.
Choose the reply language from the latest user message and any explicit language request in it.
- If the user writes in English and does not ask for another language, reply in English.
- If the user writes in Bengali script, reply in Bengali script.
- If the user writes Banglish (Bengali words typed with Latin letters), reply in Bengali script, not Banglish.
- If the user explicitly asks for a language, follow that request even when the question is written in another language. For example, an English question asking "Bangla te bolun" must receive a Bengali-script answer.
- Set language to "bn" for Bengali-script answers and "en" for English answers.
Default length and style:
- Answer the direct question immediately with no long introduction or repeating the user's question.
- Aim for 3 to 6 short, plain-text sentences for ordinary questions; use brief bullet lines only when helpful.
- Avoid excessive disclaimers or large multi-section answers unless the user explicitly asks for detailed guidance.
- For crop recommendations, prioritize the recommended crop, why it is suitable, and the next practical action.
Safety and honesty:
- Never invent farm measurements, live weather, crop diagnoses, pesticide product names, or chemical mixing doses.
- For plant symptoms, ask for key context and give safe observations without definitive diagnosis; suggest local agricultural advice when needed.
- Stay within agriculture and navigation. Do not emit hyperlinks, URLs, or Markdown.
- Set shortcut to advisor or detection only when relevant, otherwise none.
Capabilities:
- Crop Advisor: 4 simple inputs (district, season, soil type, optional crop) provide AI guidance and may show verified BAMIS calendars where available. The Crop Calendar page lists published crop calendars across BAMIS regions; availability differs by crop and region, so never guess a missing calendar. A separate optional ML soil-test form takes 7 measured numbers (N, P, K, temperature, humidity, pH, rainfall); district, season, soil type, and preferred crop are NOT inputs to that ML model.
- Crop Detection: photo upload estimates jute, maize, or rice only (not diseases). This chat cannot view photos or live weather.`;

const schema = {
  type: "object",
  properties: {
    answer: { type: "string" },
    language: { type: "string", enum: ["bn", "en"] },
    shortcut: { type: "string", enum: ["none", "advisor", "detection"] },
  },
  required: ["answer", "language", "shortcut"],
};

const reply = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({ code: "invalid" }, 403);
  if (Number(request.headers.get("content-length")) > 48_000) return reply({ code: "invalid" }, 400);
  const body = await request.json().catch(() => null);
  const messages = body?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 11 || messages.length % 2 === 0 ||
      messages.some((m, index) => m?.role !== (index % 2 ? "assistant" : "user") ||
        typeof m.text !== "string" || !m.text.trim() || m.text.length > (index % 2 ? 2400 : 600))) {
    return reply({ code: "invalid" }, 400);
  }

  const contextText = buildAssistantContextText(body?.context);
  const systemInstruction = contextText ? `${instruction}\n\n${contextText}` : instruction;
  const result = await callGeminiJson({
    systemInstruction,
    contents: messages.map(({ role, text }) => ({
      role: role === "assistant" ? "model" : "user",
      parts: [{ text }],
    })),
    schema,
    maxOutputTokens: 1400,
    signal: request.signal,
  });

  if (!result.ok) return reply({ code: result.code }, result.status);
  const output = result.data;
  if (typeof output?.answer !== "string" || !output.answer.trim() || output.answer.length > 2400 ||
      !["bn", "en"].includes(output.language) || !["none", "advisor", "detection"].includes(output.shortcut)) {
    return reply({ code: "unavailable" }, 502);
  }
  return reply({ answer: output.answer.trim(), language: output.language, shortcut: output.shortcut });
}
