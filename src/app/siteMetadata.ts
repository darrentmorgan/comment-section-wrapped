import type { Metadata } from "next";
import { liveToolEnabled } from "@/lib/liveTool";

const title = "Comment Section Wrapped";
// The channel in the demo is made up; the 7-way comparison is real and ran on other comments. Keep the two apart here.
const description = "A villain, a redemption arc and a regular called Barb. Watch AI read a made-up comment section, "
  + (liveToolEnabled() ? "see how 7 real AI readers compared, or bring your own keys and read any channel." : "and see how 7 real AI readers compared.");

// Chat apps and X need absolute image URLs, hence metadataBase. Set SITE_URL at build time when hosting elsewhere.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://wrapped.notatowel.com"),
  title,
  description,
  openGraph: {
    type: "website",
    url: "/",
    siteName: title,
    title,
    description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "I made AI read your whole comment section." }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
};
