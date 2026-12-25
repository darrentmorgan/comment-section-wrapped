import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Privacy from "@/app/privacy/page";
import { checkOpenRouterKey, checkScaleDownKey, checkYouTubeKey } from "@/lib/keycheck";
import { LIVE_TOOL_OFF, liveToolEnabled } from "@/lib/liveTool";
import { completeOpenRouterSignIn, startOpenRouterSignIn } from "@/lib/openrouterAuth";
import { runAnalysis } from "@/lib/pipeline";
import { ytGet } from "@/lib/youtube";
import type { ProgressEvent } from "@/lib/types";
import { demoOnlyHeaders } from "../../../scripts/write-headers";
import { Hero } from "../Hero";
import { streamAnalysis } from "../useAnalyze";

const hero = (props = {}) => renderToStaticMarkup(createElement(Hero, { onRun: vi.fn(), streamer: true, keys: {}, onKeysChange: vi.fn(), remember: false, onRemember: vi.fn(), ...props }));
const keys = { YOUTUBE_API_KEY: "yt-test", SCALEDOWN_API_KEY: "sd-test" };
const fetcher = vi.fn();

beforeEach(() => { fetcher.mockReset(); vi.stubGlobal("fetch", fetcher); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });

describe("the build switch", () => {
  it("is on only when set to exactly on", () => {
    for (const value of [undefined, "", "off", "0", "false", "true", "1"]) {
      vi.stubEnv("NEXT_PUBLIC_LIVE_TOOL", value);
      expect(liveToolEnabled()).toBe(false);
    }
    vi.stubEnv("NEXT_PUBLIC_LIVE_TOOL", "on");
    expect(liveToolEnabled()).toBe(true);
  });
  it("is compiled into the site as off when unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_LIVE_TOOL", undefined);
    vi.resetModules();
    expect((await import("../../../next.config")).default.env?.NEXT_PUBLIC_LIVE_TOOL).toBe("off");
  });
});

describe("a demo-only build", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_LIVE_TOOL", undefined));

  it("hides the live tool, even after a sign-in return or a failed run", () => {
    const html = hero({ keysOpen: true, agreed: true, initialValue: "@someone" });
    expect(html).toContain("Watch the demo");
    for (const text of ["any channel", "your own keys", "<input", "<form", "I agree"]) expect(html).not.toContain(text);
  });
  it("refuses a run without contacting anyone, keys or not", async () => {
    for (const env of [keys, {}]) {
      const events: ProgressEvent[] = [];
      await runAnalysis({ channel: "@test" }, (e) => events.push(e), { env });
      expect(events).toEqual([{ type: "error", message: LIVE_TOOL_OFF }]);
    }
    const streamed = [];
    for await (const e of streamAnalysis({ channel: "@test" }, { youtube: "yt-test", scaledown: "sd-test" }, new AbortController().signal)) streamed.push(e);
    expect(streamed).toEqual([{ type: "error", message: LIVE_TOOL_OFF }]);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("refuses direct YouTube calls, key checks and sign-in", async () => {
    await expect(ytGet("channels", {}, { key: "yt-test", quota: { used: 0 } })).rejects.toThrow(LIVE_TOOL_OFF);
    for (const check of [checkYouTubeKey, checkOpenRouterKey, checkScaleDownKey]) expect(await check("k")).toEqual({ ok: false, message: LIVE_TOOL_OFF });
    await expect(startOpenRouterSignIn("https://example.com/")).rejects.toThrow(LIVE_TOOL_OFF);
    await expect(completeOpenRouterSignIn("?code=x")).rejects.toThrow(LIVE_TOOL_OFF);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("still plays the made-up demo", async () => {
    const events: ProgressEvent[] = [];
    await runAnalysis({ channel: "x", demo: true }, (e) => events.push(e), { env: {}, sleep: async () => {} });
    expect(events.some((e) => e.type === "result" && e.result.demo)).toBe(true);
  });
  it("has a privacy page and link preview that do not offer the live tool", async () => {
    const html = renderToStaticMarkup(createElement(Privacy));
    expect(html).toContain("It only plays a demo");
    expect(html).not.toContain("Remember on this device");
    vi.resetModules();
    expect((await import("@/app/siteMetadata")).metadata.description).not.toMatch(/keys|any channel/);
  });
  it("blocks every outside host in the content security policy", () => {
    const strict = demoOnlyHeaders(readFileSync("public/_headers", "utf8"));
    expect(strict).not.toContain("https://");
    for (const rule of ["default-src 'self'", "connect-src 'self';", "img-src 'self' data:;", "form-action 'self'\n", "frame-ancestors 'none'", "nosniff"]) expect(strict).toContain(rule);
    expect(() => demoOnlyHeaders("/*\n  X-Test: 1")).toThrow(/connect-src/);
  });
});
