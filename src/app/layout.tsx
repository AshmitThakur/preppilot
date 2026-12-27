import type { Metadata } from "next";
import { Archivo, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const headline = Archivo({ variable: "--font-headline", subsets: ["latin"], axes: ["wdth"] });
const sans = Source_Sans_3({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PrepPilot",
  description:
    "Paste a job description. Get a one-page brief on the company, the role, and what they'll ask you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${headline.variable} ${sans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
