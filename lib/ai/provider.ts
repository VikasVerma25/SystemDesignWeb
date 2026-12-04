/** Gemini is overloaded or rate-limiting: worth retrying later. */
export class AiBusyError extends Error {}

/** Waits before retry 1 and retry 2 when the provider is busy (429/5xx). */
const RETRY_WAITS_MS = [2_000, 5_000];
const BUSY = new Set([429, 500, 502, 503, 504]);

/**
 * The one place that talks to an LLM vendor (server only: reads GOOGLE_API_KEY).
 * To switch provider, reimplement generateJson; callers validate the result themselves.
 */
export async function generateJson(prompt: string, responseSchema: object): Promise<unknown> {
  const key = process.env.GOOGLE_API_KEY;
  if (!key) throw new Error("GOOGLE_API_KEY is not set");
  const model = process.env.GOOGLE_MODEL ?? "gemini-3.5-flash";
  let res: Response;
  for (let attempt = 0; ; attempt++) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema },
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (res.ok || !BUSY.has(res.status) || attempt >= RETRY_WAITS_MS.length) break;
    await new Promise((r) => setTimeout(r, RETRY_WAITS_MS[attempt]));
  }
  if (!res.ok) {
    const msg = `Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`;
    throw BUSY.has(res.status) ? new AiBusyError(msg) : new Error(msg);
  }
  const data = await res.json();
  const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.find((p) => typeof p.text === "string" && !p.thought)?.text;
  if (typeof text !== "string") throw new Error("Gemini returned no text");
  return JSON.parse(text);
}
