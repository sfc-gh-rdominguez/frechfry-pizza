import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryIcon } from "@/components/chrome/CategoryIcon";
import { Providers } from "@/components/chrome/Motion";
import { Search } from "@/components/chrome/Search";
import { categories, categoryHref } from "@/lib/content/graph";
import "@/styles/theme.css";
import "@/styles/site.css";
import "@/styles/stage.css";

export const metadata: Metadata = {
  title: { default: "Snowflake concepts, illustrated", template: "%s · Snowflake concepts, illustrated" },
  description: "Snowflake concepts explained with short narratives and step-by-step diagrams.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <a className="skip" href="#main">Skip to content</a>
          <nav className="nav">
            <Link href="/" className="brand"><span className="brand-mark" aria-hidden>❄</span> Snowflake concepts, illustrated</Link>
            <Search />
            <ul>
              {categories.map((c) => (
                <li key={c.slug}><Link href={categoryHref(c)}><CategoryIcon name={c.icon} size={14} /> {c.title}</Link></li>
              ))}
            </ul>
          </nav>
          <main id="main" className="app">{children}</main>
          <footer className="foot small dim">
            <span>The diagrams are simulations. Each topic links to the Snowflake documentation it is based on.</span>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
