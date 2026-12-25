// pnpm demo: writes the made-up channel's demo to public/demo. Deterministic, no keys, no network.
// showdown.json beside it is not written here: it holds real measurements from a separate test (docs/SHOWDOWN_NOTES.md).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DEMO_RUN_ID, generateDemo } from "../src/lib/demo";
import { demoEvents } from "../src/lib/demoRun";

export function demoFiles(): Record<string, string> {
  const data = generateDemo();
  const events = demoEvents(data);
  return {
    "index.json": JSON.stringify({ runs: [{ id: DEMO_RUN_ID, channelTitle: data.channel.title, madeUp: true, comments: data.comments.length }] }),
    [`${DEMO_RUN_ID}/events.json`]: JSON.stringify(events),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  for (const [name, body] of Object.entries(demoFiles())) {
    const file = path.join("public/demo", name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, body);
    console.log(`${file}: ${(Buffer.byteLength(body) / 1024).toFixed(0)} KiB`);
  }
}
