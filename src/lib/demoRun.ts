// Plays the made-up channel through the same maths as a live run and returns it as timed events. No clock and no
// network, so the same data always gives the same events. Cost and time are estimates: nothing is sent to a model.
import type { DemoData } from "./demo";
import { buildPersonas, computeMostLoyal, computeTotals, perVideoStats, topComments } from "./personas";
import type { TimedEvent } from "./replay";
import { usdForTokens } from "./scaledown";
import type { ClassifiedComment, WrappedResult } from "./types";
import { MEASURED_COMMENTS_PER_SEC, MEASURED_TOKENS_PER_COMMENT, isMadeUpChannel } from "./util";

const BATCH = 50;
const TICKS = 150;
const SAMPLES = 4;
const FETCH_ENDS = 0.55; // the pull finishes this far into the run...
const READ_STARTS = 0.12; // ...and reading starts here

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Slightly bursty progress. */
const curve = (x: number) => clamp01(x + 0.035 * Math.sin(x * Math.PI * 9) * (1 - x));

export function demoEvents(data: DemoData, note = "Made-up channel"): TimedEvent[] {
  // YouTube lists the newest video first and the newest comment first; the demo reads in the same order.
  const rank = new Map(data.videos.map((v, i) => [v.id, i]));
  const order = [...data.comments].sort((a, b) => rank.get(a.videoId)! - rank.get(b.videoId)! || (a.publishedAt < b.publishedAt ? 1 : -1));
  const total = order.length;
  const readMs = (total / MEASURED_COMMENTS_PER_SEC) * 1000;
  const mainMs = readMs / (1 - READ_STARTS);
  const lead = mainMs * 0.03;

  const costOf = (comments: number) => usdForTokens(comments * MEASURED_TOKENS_PER_COMMENT);
  const seen = new Set<string>();
  const peopleAt = order.map((c) => seen.add(c.authorId).size);

  const out: TimedEvent[] = [];
  const at = (t: number, event: TimedEvent["event"]) => out.push({ t: Math.round(t), event });
  at(0, { type: "status", stage: "resolving", message: `${note}. Finding it…` });
  at(0, { type: "channel", channel: data.channel });
  at(lead / 2, { type: "status", stage: "videos", message: "Listing videos that do not exist…" });
  at(lead, { type: "videos", videos: data.videos });
  at(lead, { type: "status", stage: "comments", message: `Pulling made-up comments from ${data.videos.length} videos…` });

  let fetched = 0;
  let done = 0;
  let announced = false;
  for (let k = 1; k <= TICKS; k++) {
    const x = k / TICKS;
    const t = lead + x * mainMs;
    const pulled = k === TICKS ? total : Math.max(fetched, Math.round(total * curve(Math.min(1, x / FETCH_ENDS))));
    if (pulled > fetched) {
      fetched = pulled;
      at(t, { type: "fetched", total: fetched, commenters: peopleAt[fetched - 1] });
    }
    if (!announced && x >= READ_STARTS) {
      announced = true;
      at(t, { type: "status", stage: "classifying", message: `Reading ${total.toLocaleString("en-US")} made-up comments…` });
    }
    const goal = k === TICKS ? total : Math.min(fetched, Math.round(total * curve(Math.max(0, (x - READ_STARTS) / (1 - READ_STARTS)))));
    if (goal <= done) continue;
    const pool = order.slice(done, goal).filter((c) => c.text.length >= 18 && c.text.length <= 120);
    const sample: ClassifiedComment[] = [];
    for (let j = 0; j < SAMPLES && pool.length; j++) {
      const c = pool[Math.floor((pool.length * (j + 0.5)) / SAMPLES)];
      if (!sample.some((s) => s.id === c.id || s.text === c.text)) sample.push(c);
    }
    done = goal;
    at(t, { type: "classified", done, total, costUsd: costOf(done), elapsedMs: Math.round(Math.max(0, (x - READ_STARTS) * mainMs)), sample });
  }

  const end = lead + mainMs;
  at(end, { type: "status", stage: "profiling", message: "Profiling commenters…" });
  const mostLoyal = computeMostLoyal(data.comments, data.videos);
  const result: WrappedResult = {
    channel: data.channel,
    videos: data.videos,
    totals: computeTotals(data.comments),
    personas: buildPersonas(data.comments, { videos: data.videos }),
    ...(mostLoyal ? { mostLoyal } : {}),
    topComments: topComments(data.comments),
    perVideo: perVideoStats(data.comments, data.videos),
    usage: { inputTokens: total * MEASURED_TOKENS_PER_COMMENT, costUsd: costOf(total), elapsedMs: Math.round(readMs), classifyCalls: Math.ceil(total / BATCH), estimated: true },
    demo: isMadeUpChannel(data.channel),
  };
  at(end + lead, { type: "result", result });
  at(end + lead, { type: "status", stage: "done", message: "Done." });
  return out;
}
