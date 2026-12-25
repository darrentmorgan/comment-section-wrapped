import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Privacy from "@/app/privacy/page";
import { generateDemo } from "@/lib/demo";
import { demoEvents } from "@/lib/demoRun";
import type { WrappedResult } from "@/lib/types";
import { Dashboard } from "../Dashboard";
import { Hero } from "../Hero";
import { Story } from "../Story";

const TERMS = 'href="https://www.youtube.com/t/terms"';
const GOOGLE = 'href="https://policies.google.com/privacy"';
const hero = (agreed: boolean) => renderToStaticMarkup(createElement(Hero, { onRun: vi.fn(), streamer: true, keysOpen: true, agreed, keys: {}, onKeysChange: vi.fn(), remember: false, onRemember: vi.fn() }));

describe("with the live tool on", () => {
  it("asks for agreement to the YouTube terms and privacy policy before any key or channel can be entered", () => {
    const before = hero(false);
    for (const text of [TERMS, GOOGLE, 'href="/privacy', "agree to be bound by", "YouTube API Services", "I agree"]) expect(before).toContain(text);
    expect(before).not.toContain("<input");
    const after = hero(true);
    expect(after).toContain('id="channel"');
    expect(after).not.toContain("I agree");
  });
  it("covers what the policies ask of a privacy page", () => {
    const html = renderToStaticMarkup(createElement(Privacy));
    for (const text of [TERMS, GOOGLE, "YouTube API Services", "agree to be bound by", "ScaleDown or OpenRouter", "an hour at most", "not YouTube data", "open an issue"]) expect(html).toContain(text);
  });
  it("credits YouTube and owns the scores on a real channel, and claims neither for the made-up demo", () => {
    const demo = demoEvents(generateDemo()).flatMap(({ event }) => event.type === "result" ? [event.result] : [])[0];
    const real = { ...demo, demo: false };
    const pages = (result: WrappedResult) => [
      renderToStaticMarkup(createElement(Dashboard, { result, onReplay: vi.fn(), onReset: vi.fn() })),
      renderToStaticMarkup(createElement(Story, { result, onFinish: vi.fn() })),
    ];
    for (const html of pages(real)) {
      expect(html).toContain('href="https://www.youtube.com/"');
      expect(html).toContain("not from YouTube");
    }
    for (const html of pages(demo)) expect(html).not.toContain("youtube.com");
  });
});
