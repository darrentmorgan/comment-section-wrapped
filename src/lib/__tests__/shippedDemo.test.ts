import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { demoFiles } from "../../../scripts/build-demo";
import { toShowdownView } from "../../components/showdown";
import { DEMO_RUN_ID } from "../demo";
import type { TimedEvent } from "../replay";

const dir = path.join(process.cwd(), "public/demo");
const read = (f: string) => readFileSync(path.join(dir, f), "utf8");
const shipped = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(dir, path.join(f.parentPath, f.name))).sort();

describe("the shipped demo is made up", () => {
  it("is exactly what `pnpm demo` generates, plus the measurements file, and nothing else", () => {
    const files = demoFiles();
    expect(shipped).toEqual([...Object.keys(files), `${DEMO_RUN_ID}/showdown.json`].sort());
    for (const [name, body] of Object.entries(files)) expect(read(name) === body, `${name} is stale: run pnpm demo`).toBe(true);
  });

  it("holds no YouTube image, link, channel id or comment id", () => {
    for (const f of shipped) expect(read(f)).not.toMatch(/ytimg|ggpht|googleusercontent|youtube\.com|youtu\.be|https?:\/\/(?!www\.w3\.org)|"UC[\w-]{22}"|"Ug[\w-]{16,}/i);
  });

  it("marks every commenter and the result as made up", () => {
    const events = JSON.parse(read(`${DEMO_RUN_ID}/events.json`)) as TimedEvent[];
    const names = JSON.stringify(events).match(/"authorName":"[^"]+"/g)!;
    expect(names.length).toBeGreaterThan(100);
    expect(names.filter((n) => !n.endsWith('_demo"'))).toEqual([]);
    const result = events.map((e) => e.event).find((e) => e.type === "result");
    expect(result?.type === "result" && result.result.demo).toBe(true);
    // the first second already says so, before anything else is on screen
    expect(events[1].event.type).toBe("channel");
  });

  it("casts the villain, the redemption, the bad day and Barb", () => {
    const events = JSON.parse(read(`${DEMO_RUN_ID}/events.json`)) as TimedEvent[];
    const last = events.map((e) => e.event).find((e) => e.type === "result");
    if (last?.type !== "result") throw new Error("no result");
    const lead = (kind: string) => last.result.personas.find((p) => p.kind === kind)?.authorName;
    expect([lead("villain_arc"), lead("redemption_arc"), lead("one_bad_day"), lead("consistent_hater")]).toEqual(["@DesktopDave_demo", "@GrumpyGordon_demo", "@sweetpea_susan_demo", "@NegativeNancy_demo"]);
    expect(last.result.mostLoyal).toMatchObject({ authorName: "@barb_demo", videosCommented: 29, totalVideos: 30 });
  });
});

describe("the model measurements shown beside it", () => {
  const body = JSON.parse(read(`${DEMO_RUN_ID}/showdown.json`));

  it("carry no comment text and no count from the channel they were measured on", () => {
    expect(body.disagreements).toEqual([]);
    expect(body.codeMisses).toEqual([]);
    expect(JSON.stringify(body)).not.toMatch(/"text"|poolSize|totalComments|Natural|toxicVsReferee|always-supportive|"projectedCostAll":\d/);
    expect(body.summary.perClassVsReferee).toEqual({});
  });

  it("are labelled as a separate, real test", () => {
    const view = toShowdownView(body)!;
    expect(view.separateSample).toBe(true);
    expect(view.simulated).toBe(false);
    expect(view.caveats[0]).toMatch(/separate, real test.*never sent to a model/);
    expect(view.readers.filter((r) => r.enabled && (r.kind === "decision" || r.kind === "llm"))).toHaveLength(7);
  });
});
