import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Sales Agent QA & A/B Eval Dashboard",
  description:
    "RevOps console for prompt A/B evaluation, rubric scoring, and weekly QA summaries on an AI sales quote assistant.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta property="og:title" content="AI Sales Agent QA & A/B Eval Dashboard" />
        <meta property="og:image" content="/thumbnail.png" />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body>
        <div className="ambient" aria-hidden="true">
          <span className="ambient-glow ambient-glow-a" />
          <span className="ambient-glow ambient-glow-b" />
        </div>
        {children}
        <footer className="site-footer">Made by Shervin Wilkinson</footer>
      </body>
    </html>
  );
}
