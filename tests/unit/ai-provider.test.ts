import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiBusyError, generateJson } from "@/lib/ai/provider";

const ok = () =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"question":"Q?"}' }] } }] }), { status: 200 });
const fail = (status: number) => new Response("nope", { status });

describe("generateJson retries", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("GOOGLE_API_KEY", "test-key");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const run = async (...responses: Response[]) => {
    const fetchMock = vi.fn();
    for (const r of responses) fetchMock.mockResolvedValueOnce(r);
    vi.stubGlobal("fetch", fetchMock);
    const result = generateJson("p", {}).then(
      (v) => ({ v }),
      (e: unknown) => ({ e }),
    );
    await vi.runAllTimersAsync();
    return { ...(await result), calls: fetchMock.mock.calls.length };
  };

  it("retries busy errors twice, then succeeds", async () => {
    const r = await run(fail(503), fail(429), ok());
    expect(r).toEqual({ v: { question: "Q?" }, calls: 3 });
  });

  it("gives up with AiBusyError after 2 retries", async () => {
    const r = await run(fail(503), fail(503), fail(503), ok());
    expect(r.calls).toBe(3);
    expect("e" in r && r.e).toBeInstanceOf(AiBusyError);
  });

  it("does not retry non-busy errors", async () => {
    const r = await run(fail(400), ok());
    expect(r.calls).toBe(1);
    expect("e" in r && r.e).not.toBeInstanceOf(AiBusyError);
  });
});
