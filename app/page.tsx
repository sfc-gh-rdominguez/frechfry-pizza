import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CategoryIcon } from "@/components/chrome/CategoryIcon";
import { Item, Stagger } from "@/components/chrome/Motion";
import { HeroScene } from "@/components/companion/HeroScene";
import { categoriesInDomain, categoryHref, domains, topic, topicHref, topicsInCategory, topicsVia } from "@/lib/content/graph";

// The scene on the home page, and the topic it comes from
const HERO = { scene: "it-keys", topic: "interactive-tables", section: "it-keys" };

export default function Home() {
  // The path starts at the first domain's first category, whether or not it has topics yet
  const firstDomain = domains.find((d) => categoriesInDomain(d.slug).length)!;
  const start = categoriesInDomain(firstDomain.slug)[0];
  const from = topic(HERO.topic)!;
  return (
    <Stagger>
      <section className="hero">
        <Item className="hero-copy">
          <span className="kicker">An unofficial companion to the Snowflake docs</span>
          <h1>See how Snowflake works, one step at a time.</h1>
          <p className="lede">Short explanations, each paired with a diagram that moves as you read it.</p>
          <div className="hero-actions">
            <Link href={categoryHref(start)} className="button primary">Start with {firstDomain.title.toLowerCase()} <ArrowRight size={15} /></Link>
            <a href="#path" className="button">See the path</a>
          </div>
        </Item>
        <Item className="hero-figure">
          <HeroScene id={HERO.scene} />
          <p className="dim small hero-from">From <Link href={`${topicHref(from)}#${HERO.section}`}>{from.title}</Link></p>
        </Item>
      </section>

      <Item as="div" className="why">
        <h2>Why this exists</h2>
        <p>
          The <a href="https://docs.snowflake.com/" target="_blank" rel="noreferrer">Snowflake documentation</a> is the source of truth, and it&apos;s
          good. It&apos;s also written to be complete, and complete is a lot to hold in your head on a first read.
        </p>
        <p>
          This is the whiteboard sketch a colleague draws before sending you off to read the real thing: a few ideas at a time, drawn
          out, with every claim linked to the page it came from. It isn&apos;t a replacement for the docs, and it&apos;ll always cover
          less. If the two ever disagree, the docs are right and this site is out of date.
        </p>
      </Item>

      <section id="path" className="domains-path">
        <Item as="header"><h2 className="section-title">The path</h2></Item>
        <Item as="div" className="dim small path-note">Four domains, in the order they&apos;re easiest to learn. Only one is written so far.</Item>
        <ol className="domain-list">
          {domains.map((d, i) => {
            const cats = categoriesInDomain(d.slug);
            const own = cats.reduce((n, c) => n + topicsInCategory(c.slug).length, 0);
            const elsewhere = new Set(cats.flatMap((c) => topicsVia(c.slug).map((v) => v.topic.slug))).size;
            return (
              <Item as="li" key={d.slug} className={`domain-step ${own ? "ready" : "pending"}`}>
                <span className="domain-n mono">{String(i + 1).padStart(2, "0")}</span>
                <div className="domain-body">
                  <strong>{d.title}</strong>
                  <span className="muted">{d.blurb}</span>
                  <span className="domain-cats">
                    {cats.map((c) => (
                      <Link key={c.slug} href={categoryHref(c)} className="chip"><CategoryIcon name={c.icon} size={13} /> {c.title}</Link>
                    ))}
                  </span>
                </div>
                <span className="domain-status small">
                  {own ? <>{own} topics</> : <span className="dim">Not written yet{elsewhere ? ` · ${elsewhere} topic${elsewhere === 1 ? "" : "s"} elsewhere touch${elsewhere === 1 ? "es" : ""} on it` : ""}</span>}
                </span>
              </Item>
            );
          })}
        </ol>
      </section>
    </Stagger>
  );
}
