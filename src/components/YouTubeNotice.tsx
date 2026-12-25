import Link from "next/link";

const linkClass = "text-bone underline underline-offset-4 hover:text-mute";
const YOUTUBE_TERMS = "https://www.youtube.com/t/terms";
const GOOGLE_PRIVACY = "https://policies.google.com/privacy";

/** Shown before the keys and the channel form. Nothing in the live tool works until the visitor agrees. */
export function YouTubeConsent({ onAgree }: { onAgree: () => void }) {
  return (
    <section aria-label="Before you start" className="w-full min-w-0 max-w-[760px] space-y-4 border border-line bg-ink p-5 text-bone sm:p-7">
      <h2 className="display-soft text-3xl">Before you start</h2>
      <p className="text-sm leading-relaxed text-mute">
        This tool uses YouTube API Services. By using it you agree to be bound by the{" "}
        <a href={YOUTUBE_TERMS} target="_blank" rel="noopener noreferrer" className={linkClass}>YouTube Terms of Service</a>. Google handles what it receives under the{" "}
        <a href={GOOGLE_PRIVACY} target="_blank" rel="noopener noreferrer" className={linkClass}>Google Privacy Policy</a>, and this site follows its own{" "}
        <Link href="/privacy/" target="_blank" className={linkClass}>privacy policy</Link>.
      </p>
      <p className="text-sm leading-relaxed text-mute">Comment text goes to the AI provider you choose. The moods, scores and characters it produces are this app&rsquo;s own guesses, not YouTube data.</p>
      <button type="button" onClick={onAgree} className="bg-bone px-6 py-3 text-sm font-semibold text-ink hover:opacity-85">I agree to the terms and the privacy policy</button>
    </section>
  );
}

/** On every screen that shows a real channel: what came from YouTube, and what this app worked out itself. */
export function YouTubeSource({ className = "" }: { className?: string }) {
  return (
    <p className={className} data-nonav>
      Channel, videos and comments from <a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">YouTube</a>. Moods, scores and characters are this app&rsquo;s own, not from YouTube.
    </p>
  );
}
