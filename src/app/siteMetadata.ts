import type { Metadata } from "next";

const title = "Comment Section Wrapped";
// One model read the whole channel; the 7-way comparison ran on a 1,000-comment sample. Keep the two apart here.
const description = "An experiment: AI read 59,751 MrBeast comments, then 7 AI readers were compared on 1,000 of them. Watch the recorded run, or bring your own keys and read any channel.";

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
