import type { Metadata } from "next";
// Fonts ship with the app (no build-time download from Google Fonts).
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/newsreader/wght.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "./globals.css";
import Providers from "./Providers";

export const metadata: Metadata = {
  title: "CareerNorth: find, tailor and apply in one place",
  description:
    "Score your resume like an ATS, search job boards and company career pages, and apply with a tailored resume, cover letter and pre-written form answers.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
