/**
 * Walks the no-keys demo of the built site (out/) in a real browser, at a phone and a laptop size.
 * Every screen is saved to screenshots/. Fails on console errors, sideways scroll, and text that is cut off,
 * off screen or on top of other text.
 *
 * A demo-only build must also ask no other host for anything. With NEXT_PUBLIC_LIVE_TOOL=on for both the build and the
 * walk, it looks at the live tool's own screens instead (no keys, so nothing is fetched).
 *
 *   pnpm build && pnpm exec playwright install chromium && pnpm walk
 */
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { chromium } from "playwright";

const ROOT = resolve("out");
const LIVE = process.env.NEXT_PUBLIC_LIVE_TOOL === "on";
const SHOTS = resolve(LIVE ? "screenshots/live-tool" : "screenshots");
const VIEWPORTS = [
  { name: "phone", width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: "laptop", width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };

/** Serves out/ with the headers in out/_headers, so the content security policy is tested too. */
function serve() {
  const headers = readFileSync(join(ROOT, "_headers"), "utf8")
    .split("\n")
    .filter((l) => /^\s+\S/.test(l))
    .map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]);
  const server = createServer((req, res) => {
    let file = join(ROOT, decodeURIComponent(new URL(req.url, "http://localhost").pathname));
    if (file !== ROOT && !file.startsWith(ROOT + sep)) return res.writeHead(400).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    const found = existsSync(file);
    if (!found) file = join(ROOT, "404.html");
    for (const [k, v] of headers) res.setHeader(k, v);
    res.writeHead(found ? 200 : 404, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

/** Runs in the page. Returns one line per layout fault that a viewer would see. */
function layoutFaults({ story }) {
  const W = document.documentElement.clientWidth;
  const H = window.innerHeight;
  const out = [];
  if (document.documentElement.scrollWidth > W || document.body.scrollWidth > W) out.push(`page scrolls sideways: ${Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)}px wide in ${W}px`);

  const blocks = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.data.replace(/\s+/g, " ").trim();
    const el = node.parentElement;
    // .wcard is the moving backdrop of comments: it runs off every edge on purpose
    if (!text || !el || el.closest("script,style,noscript,.wcard,option")) continue;
    let opacity = 1;
    let hidden = false;
    let clip = null;
    let scroller = null;
    let ellipsis = false;
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      opacity *= Number(s.opacity);
      if (s.display === "none" || s.visibility === "hidden" || (a.offsetWidth <= 2 && s.position === "absolute")) hidden = true;
      if (s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none") ellipsis = true;
      if (!clip && s.overflowX !== "visible") clip = a;
      if (!scroller && ["auto", "scroll"].includes(s.overflowX)) scroller = a;
    }
    if (hidden || opacity < 0.1) continue;
    // a wide table in its own sideways scroller is fine, and its pinned column covers other cells while it scrolls
    if (scroller && scroller.scrollWidth > scroller.clientWidth) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    if (!rects.length) continue;
    const label = JSON.stringify(text.slice(0, 50));
    const box = clip?.getBoundingClientRect();
    // a text box is taller than its letters, so allow a quarter of the line above and below
    for (const r of rects) {
      const slack = r.height * 0.25;
      if (r.left < -1 || r.right > W + 1) out.push(`off the side of the screen: ${label}`);
      else if (story && (r.top + slack < 0 || r.bottom - slack > H)) out.push(`off the top or bottom of the slide: ${label}`);
      else if (box && !ellipsis && (r.left < box.left - 2 || r.right > box.right + 2 || r.top + slack < box.top || r.bottom - slack > box.bottom)) {
        out.push(`cut off: ${label}`);
      }
    }
    const visible = box ? rects.filter((r) => r.bottom <= box.bottom + 2 && r.top >= box.top - 2 && r.right <= box.right + 2 && r.left >= box.left - 2) : rects;
    blocks.push({ el, label, rects: visible.map((r) => ({ l: r.left + 1, r: r.right - 1, t: r.top + r.height * 0.25, b: r.bottom - r.height * 0.25 })) });
  }
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const [a, b] = [blocks[i], blocks[j]];
      if (a.rects.some((p) => b.rects.some((q) => p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b))) out.push(`text on top of text: ${a.label} and ${b.label}`);
    }
  }
  return [...new Set(out)];
}

/** Plants one of each fault and stops the run if the detector misses any, so a clean walk means something. */
async function checkDetector(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const row = (style, inner) => `<div style="position:absolute;white-space:nowrap;font:20px sans-serif;${style}">${inner}</div>`;
  await page.setContent(
    row("top:0;left:0", "fine") +
      row("top:100px;left:350px", "runs off the side") +
      row("top:200px;left:0;width:40px;overflow:hidden", "cut by its box") +
      row("top:300px;left:0", "underneath") + row("top:304px;left:20px", "on top") +
      row("top:838px;left:0", "below the slide"),
  );
  const found = await page.evaluate(layoutFaults, { story: true });
  const expected = [/^page scrolls sideways/, /^off the side.*runs off/, /^cut off.*cut by/, /^text on top.*underneath.*on top/, /^off the top or bottom.*below/];
  const missed = expected.filter((e) => !found.some((f) => e.test(f)));
  if (missed.length || found.some((f) => f.includes("fine"))) throw new Error(`The layout check is broken. Missed: ${missed.join(", ") || "none"}. Found: ${found.join("; ")}`);
  await page.close();
}

async function walk(browser, origin, { name, ...size }) {
  const { width, height, ...device } = size;
  const context = await browser.newContext({ viewport: { width, height }, ...device });
  const page = await context.newPage();
  const faults = [];
  let where = "start";
  let shot = 0;
  const fault = (what) => {
    const line = `${name} / ${where}: ${what}`;
    if (!faults.includes(line)) faults.push(line);
  };
  page.on("pageerror", (e) => fault(`page error: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    // An avatar missing on YouTube's image host is not a fault in this site; the initials show in its place.
    const from = m.location().url;
    if (/Failed to load resource/.test(m.text()) && from && !from.startsWith(origin)) return console.log(`  note: ${where}: ${m.text()} ${from}`);
    fault(`console error: ${m.text()}`);
  });

  page.on("request", (r) => {
    if (!LIVE && /^(https?|wss?):/.test(r.url()) && !r.url().startsWith(origin)) fault(`demo-only build asked another host: ${new URL(r.url()).origin}`);
  });

  const look = async (label, { story = false, fullPage = false, demo = false } = {}) => {
    where = label;
    for (const f of await page.evaluate(layoutFaults, { story })) fault(f);
    // every screen a viewer could screenshot and share has to say the channel is made up
    if (demo && !/made[- ]up/i.test(await page.locator("body").innerText())) fault("nothing on screen says the demo is made up");
    // text shortened with an ellipsis is by design, but worth a look in the screenshot
    const shortened = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => !e.closest(".wcard") && ((getComputedStyle(e).webkitLineClamp !== "none" && e.scrollHeight > e.clientHeight + 2) || (getComputedStyle(e).textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1))).map((e) => e.textContent.trim().slice(0, 50)));
    const file = `${name}-${String(++shot).padStart(2, "0")}-${label}.png`;
    await page.screenshot({ path: join(SHOTS, file), fullPage });
    console.log(`  ${file}${shortened.length ? ` (shortened: ${shortened.map((t) => JSON.stringify(t)).join(", ")})` : ""}`);
  };

  await page.goto(`${origin}/`);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.waitForTimeout(1500);
  await look("home", { fullPage: true, demo: true });
  const liveButton = page.getByRole("button", { name: /any channel/i });
  if (LIVE) {
    await liveButton.click();
    await look("consent", { fullPage: true });
    if (await page.locator("input").count()) fault("keys or channel can be typed before the terms are agreed to");
    await page.getByRole("button", { name: /^I agree/ }).click();
    await page.waitForTimeout(500);
    if (!(await page.locator("#channel").count())) fault("agreeing does not open the channel form");
    await look("keys", { fullPage: true });
  } else if ((await liveButton.count()) || (await page.locator("input").count())) fault("the live tool shows in a demo-only build");
  await page.goto(`${origin}/privacy/`);
  await look("privacy", { fullPage: true });
  if (LIVE) {
    await context.close();
    return faults;
  }
  // a stray sign-in return must not open or contact anything
  await page.goto(`${origin}/?code=stray`);
  await page.getByRole("heading", { level: 1 }).waitFor();
  where = "stray sign-in return";
  if (await page.locator("input").count()) fault("a sign-in return opens the live tool in a demo-only build");

  await page.goto(`${origin}/?replay=latest`);
  await page.getByText("comments pulled").waitFor();
  await page.waitForTimeout(6000);
  await look("reading", { demo: true });
  await page.locator(".story-root").waitFor({ timeout: 60_000 });
  // Hold the slide timer without the Paused badge, so each slide can be left to finish its animation.
  await page.addStyleTag({ content: `.story-root [style*="barfill"] { animation-play-state: paused !important; }` });
  const status = page.locator(".story-root [role=status]");
  for (let i = 1, total = 1; i <= total; i++) {
    where = `slide-${i}`;
    await page.getByText(new RegExp(`^Slide ${i} of`)).waitFor({ state: "attached" });
    total = Number((await status.textContent()).match(/of (\d+)/)[1]);
    if (total < 10) fault(`only ${total} slides`);
    // the slide's own time on screen, which is what a viewer gets
    const ms = await page.locator('.story-root [style*="barfill"]').evaluate((el) => parseFloat(getComputedStyle(el).animationDuration) * 1000);
    await page.waitForTimeout(ms);
    const title = await page.locator(".story-root h2").first().textContent({ timeout: 1000 }).catch(() => "");
    await look(`slide-${i}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30)}`, { story: true, demo: true });
    if (i < total) await page.keyboard.press("ArrowRight");
  }
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Replay story" }).waitFor();
  await page.waitForTimeout(2000);
  await look("dashboard-top", { demo: true });
  await look("dashboard", { fullPage: true, demo: true });
  await context.close();
  return faults;
}

rmSync(SHOTS, { recursive: true, force: true });
mkdirSync(SHOTS, { recursive: true });
const server = await serve();
const browser = await chromium.launch();
try {
  const origin = `http://127.0.0.1:${server.address().port}`;
  await checkDetector(browser);
  const faults = (await Promise.all(VIEWPORTS.map((v) => walk(browser, origin, v)))).flat();
  if (faults.length) {
    console.error(`\n${faults.length} fault(s):\n${faults.map((f) => `- ${f}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("\nNo faults.");
} finally {
  await browser.close();
  server.close();
}
