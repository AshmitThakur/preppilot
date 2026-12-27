import type { Metadata } from "next";
import { B612_Mono, Hind, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const headline = Hind({ variable: "--font-headline", subsets: ["latin"], weight: "700" }); // close to real airport signs
const sans = Source_Sans_3({ variable: "--font-sans", subsets: ["latin"] });
const mono = B612_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "700"] }); // made for cockpit screens

export const metadata: Metadata = {
  title: "PrepPilot",
  description:
    "Paste a job description. Get a one-page brief on the company, the role, and what they'll ask you.",
};

/** Runs before anything is drawn: the saved theme, or the device's. Doing this later would flash the wrong one. */
const setTheme = `(function(){var t;try{t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=t==="light"||t==="dark"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the script adds data-theme before React starts, which is expected.
    <html
      lang="en"
      className={`${headline.variable} ${sans.variable} ${mono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: setTheme }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
