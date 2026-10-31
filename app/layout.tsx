import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageTransition, Providers } from "@/components/chrome/Motion";
import { Rail, RAIL_BOOT } from "@/components/chrome/Rail";
import { RailToggle } from "@/components/chrome/RailNav";
import { Search } from "@/components/chrome/Search";
import "@/styles/theme.css";
import "@/styles/site.css";
import "@/styles/stage.css";
import "@/styles/transitions.css";

export const metadata: Metadata = {
  title: { default: "Snowflake concepts, illustrated", template: "%s · Snowflake concepts, illustrated" },
  description: "Snowflake concepts explained with short narratives and step-by-step diagrams.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: RAIL_BOOT }} /></head>
      <body>
        <Providers>
          <a className="skip" href="#main">Skip to content</a>
          <nav className="nav">
            <RailToggle />
            <Link href="/" className="brand"><span className="brand-mark" aria-hidden>❄</span> Snowflake concepts, illustrated</Link>
            <Search />
          </nav>
          <Rail />
          <main id="main" className="app"><PageTransition>{children}</PageTransition></main>
          <footer className="foot small dim">
            <span>The diagrams are simulations. Each topic links to the Snowflake documentation it is based on.</span>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
