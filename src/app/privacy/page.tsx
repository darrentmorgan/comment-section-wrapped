import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { liveToolEnabled } from "@/lib/liveTool";

export default function Privacy() {
  const live = liveToolEnabled();
  return (
    <main className="mx-auto max-w-[760px] px-6 py-20 text-bone">
      <Link href="/" className="kicker hover:text-bone">Comment Section Wrapped</Link>
      <h1 className="display mt-10 text-6xl">Privacy</h1>
      <div className="mt-8 space-y-6 text-base leading-relaxed text-mute [&_a]:text-bone [&_a]:underline [&_a]:underline-offset-4">
        <p>This is a static site: no server, no accounts, no analytics and no cookies.</p>
        {live ? <>
          <p>Your API keys stay in your browser, in this tab only unless you choose “Remember on this device”. Keys are sent only to the provider they belong to: ScaleDown, OpenRouter or Google. Use “Forget keys” to remove them from this browser.</p>
          <p>The site uses browser storage only: session storage for keys and the sign-in handshake, and local storage for keys only if you tick Remember on this device.</p>
          <p>When you run a real channel, thumbnails and avatars load from YouTube/Google image hosts, which can see your IP address.</p>
          <p>Comments you analyse are fetched by your browser from YouTube with your key. The app processes the results in your browser and sends comment text to your chosen classifier, ScaleDown or OpenRouter, for analysis. That provider handles the text under its own privacy policy. Comments are never uploaded to this site or written to your device. They stay in this tab’s memory, with a copy kept for an hour at most so the same channel can be run again. Close or reload the tab and everything is gone.</p>
          <p>Real channels play with commenter names masked: streamer mode is on by default. Please do not use the results to target individuals.</p>
        </> : <p>It only plays a demo. It asks for no keys, stores nothing on your device, loads nothing from YouTube and sends nothing to an AI model. The code can also read a real channel, but that part is switched off here.</p>}
        <p>The demo is made up: the channel, its videos, the people, their comments and every count. It holds no YouTube data. The model comparison beside it is a separate, real test, and shows only how the models did, never the comments they read.</p>
        {live && <>
          <p>This app uses YouTube API Services. By using it to read a channel you agree to be bound by the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>. Google’s handling of your data is covered by the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>. You can <a href="https://security.google.com/settings/security/permissions">revoke access in your Google security settings</a> or delete the API key in the Google Cloud console.</p>
          <p>The moods, scores and characters are this app’s own guesses, made with an AI model. They are not YouTube data.</p>
        </>}
        <p>The <a href={process.env.NEXT_PUBLIC_REPO_URL || "https://github.com/darrentmorgan/comment-section-wrapped"}>source code</a> is available to inspect. For questions or complaints, open an issue there.</p>
      </div>
      <div className="mt-12 border-t border-line"><SiteFooter /></div>
    </main>
  );
}
