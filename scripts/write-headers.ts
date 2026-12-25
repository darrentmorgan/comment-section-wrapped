// Runs after `next build`. A demo-only build talks to nobody, so its content security policy says so too: the browser
// itself then blocks YouTube and the AI providers, whatever the page tries. Same switch as src/lib/liveTool.ts.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { liveToolEnabled } from "../src/lib/liveTool";

const DEMO_ONLY: Record<string, string> = {
  "connect-src": "'self'",
  "img-src": "'self' data:",
  "form-action": "'self'",
};

export function demoOnlyHeaders(headers: string): string {
  for (const [directive, value] of Object.entries(DEMO_ONLY)) {
    const pattern = new RegExp(`(\\b${directive}) [^;\\n]*`);
    if (!pattern.test(headers)) throw new Error(`_headers has no ${directive} to tighten.`);
    headers = headers.replace(pattern, `$1 ${value}`);
  }
  return headers;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const file = path.resolve("out/_headers");
  if (!liveToolEnabled()) writeFileSync(file, demoOnlyHeaders(readFileSync(file, "utf8")));
  console.log(liveToolEnabled() ? "Live tool: on" : "Live tool: off, this build only plays the demo");
}
