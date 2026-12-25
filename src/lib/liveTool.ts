// The one switch for the bring-your-own-key tool. Set at build time: NEXT_PUBLIC_LIVE_TOOL=on pnpm build.
// Anything else, including nothing, gives a site that only plays the made-up demo. The README says why.

export const LIVE_TOOL_OFF = "This site only plays the demo. Reading real channels is switched off.";

export function liveToolEnabled(): boolean {
  return process.env.NEXT_PUBLIC_LIVE_TOOL === "on";
}

/** Called first by everything that would sign in, check a key or fetch from YouTube, so hiding a button is not the only guard. */
export function assertLiveTool(): void {
  if (!liveToolEnabled()) throw new Error(LIVE_TOOL_OFF);
}
