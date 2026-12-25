# Comment Section Wrapped

A browser-only experiment in how AI models read a YouTube comment section. It labels moods, groups recurring commenters and plays the result as a Wrapped-style story. A model showdown compares readers' cost, latency and agreement, with caveats; agreement is not accuracy. No vendor sponsors or endorses this project.

There is no public site yet. The demo plays on your own machine and needs no keys:

```bash
pnpm i && pnpm build
python3 -m http.server 4871 --directory out   # any static file server works
```

Then open `http://localhost:4871/?replay=latest`.

The demo channel, "Moderately Assembled", is made up, and so are its videos, commenters, comments and counts. Meet Dave, who suggested a standing desk video and has not let it go; Gordon, who came to be rude and got organised by accident; and Barb, who does not own a desk. No YouTube data ships with this repo.

The model showdown in the demo is the one real part. I ran it on 14 October 2026 on 1,000 real comments, which are not included; only the results about the models are. The models never read the made-up comments.

## The live tool is switched off by default

The code can also read a real channel with your own keys. A normal build only plays the demo: the button and forms are gone, the functions that would contact YouTube or an AI provider refuse to run, and on Cloudflare Pages the content security policy blocks those hosts. One switch, set at build time, turns it on:

```bash
NEXT_PUBLIC_LIVE_TOOL=on pnpm dev                  # or: NEXT_PUBLIC_LIVE_TOOL=on pnpm build
```

Why it is off, from reading YouTube's rules in December 2026 (this is not legal advice):

- **Mood scores need permission.** The [developer policies](https://developers.google.com/youtube/terms/developer-policies) (III.E.4.h) say an app must not use API data "to create new or derived data or metrics". An [added policy](https://developers.google.com/youtube/terms/derived-metrics-policy) does allow sentiment read from comments, using aggregate data, but [only for audited developers](https://developers.google.com/youtube/terms/revision-history) with an analytics use case who applied for it.
- **Visitors' own keys look like the wrong fit.** The same policies (III.D.1) ask for exactly one API project per app and say not to let others use your key. Here every visitor would bring a different project, and an approval would not cover them.
- **Labels on single commenters go further.** The added policy talks about aggregate sentiment, not a verdict on one person.

Before switching it on for a public site: get one API project through Google's [compliance audit and quota form](https://support.google.com/youtube/contact/yt_api_form) with the Analytics & Reporting use case, replace visitor keys with that project, and ask about the per-person characters. Also still to do then: the official "developed with YouTube" logo ([branding rules](https://developers.google.com/youtube/terms/branding-guidelines)), and the full text, video title and channel name with every comment shown ([minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality)).

## Bring your own keys

This section applies when the live tool is switched on. Choose **Run it on any channel** and agree to the terms. Supply a [free ScaleDown key](https://scaledown.xyz), or use **Sign in with OpenRouter** (you can also paste an [OpenRouter key](https://openrouter.ai/keys)). You also need a YouTube Data API key:

1. [Create a Google Cloud project](https://console.cloud.google.com/projectcreate).
2. [Enable YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com).
3. [Create an API key](https://console.cloud.google.com/apis/credentials). Restrict it to your site under Websites and to YouTube Data API v3.

Select the provider and limits before running. The preview estimates model cost and YouTube quota; actual totals depend on available comments. Default: 60 videos, 300 top comments per video. Runs spend your own provider credits and quota.

Keys stay in this tab unless you opt into **Remember on this device**. **Forget keys** clears browser storage. There is no server, account system, analytics or cookies. Comments are fetched from YouTube by your browser and sent directly to the selected classifier; the site does not receive or archive them.

## Local development

Requires Node 22 and pnpm:

```bash
pnpm i && pnpm dev
```

Open the URL Next prints. No environment variables are needed for the site. `?replay=latest` plays the demo; `pnpm demo` regenerates it from `src/lib/demo-text.ts` and `src/lib/demo.ts`; with the live tool switched on, `?mock=1` enables the synthetic dev stream. `&pace=fast` shortens story slides; `&debug=1` shows the replay id.

## Deploy to Cloudflare Pages

Connect the repository, set the build command to `pnpm build` and the output directory to `out`. Environment variables: none needed on `wrapped.notatowel.com`; on any other address set `SITE_URL` (for example `https://your-project.pages.dev`) so link previews point at the right host. Leave `NEXT_PUBLIC_LIVE_TOOL` unset to publish the demo only. The build embeds Cloudflare's commit SHA (or GitHub's, or the current git commit) for the footer. The export includes `/privacy/`, `/demo/` and `_headers`.

To verify where keys go, open the DevTools **Network** tab and test or run with your keys. In a demo-only build there are no requests to other hosts. With the live tool on, requests go straight to `api.scaledown.xyz`, `openrouter.ai` or `www.googleapis.com`. On Cloudflare Pages, the CSP in `public/_headers` blocks connections to any other destination. Local Next dev does not apply Cloudflare's headers. Fonts are self-hosted by `next/font`.

## Responsible use

Streamer mode is on by default: keep it on when sharing results, mask names, and don't target individuals. Model labels are uncertain interpretations. Names show in the demo because nobody in it exists. See [Privacy](src/app/privacy/page.tsx).

## How it works

1. `src/lib/youtube.ts` resolves a channel, lists uploads and fetches top comments using your key.
2. `src/lib/scaledown.ts` or `src/lib/openrouter.ts` classifies comment text directly through your chosen provider.
3. `src/lib/personas.ts` groups results and detects recurring patterns in the browser.
4. `src/lib/pipeline.ts` emits progress events directly to the UI; no API routes are deployed.
5. Static `/demo/<id>/events.json` and `showdown.json` power the demo story.

Deeper notes: [ScaleDown notes](docs/SCALEDOWN_NOTES.md) and [showdown notes](docs/SHOWDOWN_NOTES.md).

## Local recordings and CLI keys

The showdown CLI is local-only: `pnpm showdown --help` shows usage. It uses provider keys from `.env.local`; copy `.env.example` and fill only the keys you need. Never commit real keys. The browser site does not read these keys or write `.runs`.

`src/lib/runs.ts` remains available for local Node tooling. A local recording in `.runs/<id>/` contains `events.jsonl`, `result.json` and `comments.jsonl`, with raw commenter data; keep it private. `scripts/export-demo.ts` turns a recording into a masked static copy for your own machine.

YouTube's [developer policy](https://developers.google.com/youtube/terms/developer-policies) lets data fetched with an API key be stored for at most 30 days. The showdown and export scripts refuse older recordings. Delete recordings and exports by then, and never commit or publish them. That is why the demo in this repo is made up.

## Model Showdown

A seeded, stratified sample (default 1,000 comments, oversampling rare vibes plus long, non-English, emoji, short and low-confidence ones) is read by every reader. Each per-comment reader answers the same two questions: which vibe, and is it genuinely hateful.

| Reader | Via | Notes |
| --- | --- | --- |
| ScaleDown classify-1 | `POST /v1/scaledown` | Decisions API, one comment per request, returns probabilities |
| Jev 1.13 | OpenRouter `alpha/decisions` | Same request shape and questions as above |
| OpenAI Decisions (gpt-6-luna) | OpenAI `v1/decisions` | Same rubric; needs `OPENAI_API_KEY`, skipped without it |
| Claude Haiku 5.5, Gemma 4 26B, GPT-5.6 Luna | OpenRouter chat, JSON output | One hard label, no probabilities |
| ScaleDown batch classify | chat route, 50 per request | **Different job**: vibe only, the app's own tuned prompt. Reported but never ranked against the rest |
| Always supportive, keyword rules | local | Free baselines, the bar to beat |
| Claude Opus 5.5 and Sonnet 5.5 | OpenRouter | **Referees**, run on a 25% subset only |

How to read the numbers:

- Cost is as reported by each API (`usage.cost`), weighted to the channel's natural mix of comments, per 1,000 comments. Retries that were billed but failed are not counted.
- Latency is ranked on a **one-request-at-a-time probe** over a random slice of the sample. The race runs every per-comment reader at the same concurrency (16 requests in flight) and also reports under-load p50 and p95. Batch lanes report time per 50-comment request.
- "Agreement" is agreement with a referee model, **not accuracy**. A reader that fails to answer counts as disagreeing. The referees are Claude models, so a Claude reader may be favoured; compare with how the two referees agree with each other.
- Two readers are called tied only if a paired test on the same comments cannot separate them.
- The sample was partly chosen using the original ScaleDown batch labels and the rubric was tuned on that output, so it leans toward that classifier's view. The Dashboard and the verdict slide print the full caveat list.

Run it locally against an existing Node recording in `.runs/<id>/` (the browser site does not save runs):

```bash
pnpm showdown --run <runId>                 # all readers whose key is set; lanes without a key are skipped, never fatal
pnpm showdown --run <runId> --only scaledown,scaledown-batch,always-supportive,rules   # ScaleDown + free baselines only
pnpm showdown --run <runId> --fresh         # ignore saved results and start over
```

Options: `--n 1000` sample size, `--referee-n 250`, `--extra 20` (extra referee passes for the funniest disagreements), `--probe 60`, `--seed N`, `--only a,b`, `--skip a,b`. Reader ids: `scaledown`, `scaledown-batch`, `jev`, `openai-decisions`, `haiku`, `gemma`, `luna`, `always-supportive`, `rules`, `referee-sonnet`, `referee-opus`.

A full run with every key costs roughly $0.70 and takes a few minutes (referees are most of it). It writes `<runs dir>/<runId>/showdown.json` (gitignored) and is resumable: a lane is reused only when its fingerprint (questions, seed, model, price, concurrency, threshold, base URL) is unchanged. Without `OPENROUTER_API_KEY` nothing breaks; the story simply shows fewer lanes, and the missing ones light up on the next run once the key exists. The site reads only exported demo showdown assets. Live browser runs have no showdown; `?mock=1` uses a clearly labelled static SIMULATED fixture.

## Recording tips

Use the demo (`?replay=latest`), or keep Streamer mode on for a real channel. Tap or Space/Right advances, Left goes back, hold pauses, Esc skips to the dashboard. Reduced motion is supported.

## Checks

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm build
pnpm showdown --help
pnpm exec playwright install chromium && pnpm walk   # after a build
```

`pnpm walk` plays the demo in a real browser at a phone and a laptop size, saves every screen to `screenshots/`, and fails on console errors, sideways scroll or text that is cut off or overlapping, or on any request to another host. With `NEXT_PUBLIC_LIVE_TOOL=on` for both the build and the walk, it checks the live tool's consent, keys and privacy screens instead. CI runs all of these on every pull request and keeps the screenshots as an artifact.

`pnpm build` produces the static `out/` directory. Preview it with a static file server; `next start` is not used for exported sites.

## Troubleshooting

- **Key rejected:** check the keys panel, provider credits, YouTube API enablement and website restrictions.
- **YouTube quota exhausted:** reduce the limits or wait for the next daily quota reset. Each page of up to 100 comments costs one unit, plus lookups.
- **Provider network error:** check your connection and retry. The providers must allow browser requests through CORS.
- **Demo missing:** check `/demo/index.json` and the exported demo id. Private `.runs` files are not available to the site.
