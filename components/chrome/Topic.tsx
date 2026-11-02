import { ArrowRight, BookMarked, FlaskConical, Link2 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { category, concept, CONCEPT_LINK, conceptHref, related, topicHref, type Topic } from "@/lib/content/graph";
import { CategoryIcon } from "./CategoryIcon";

// Server-rendered pieces around a topic: chips, cards, and the panels that
// tie one topic to the rest of the site.

export function PreviewBadges({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <span className="preview" title="Preview features may change, and need to be enabled on your account">
      <FlaskConical size={13} /> Preview: {items.join(", ")}
    </span>
  );
}

export function TopicCard({ t, via }: { t: Topic; via?: string[] }) {
  const home = category(t.category)!;
  return (
    <Link href={topicHref(t)} className="card topic-card">
      <span className="kicker" data-pagefind-ignore><CategoryIcon name={home.icon} size={13} /> {home.title}</span>
      <strong className="topic-card-title">{t.title}</strong>
      <span className="muted small">{t.summary}</span>
      <span className="topic-card-foot small" data-pagefind-ignore>
        <span className="dim">{t.level} · {t.minutes} min</span>
        {via && <span className="dim">via {via.join(", ")}</span>}
        <span className="go">Open <ArrowRight size={13} /></span>
      </span>
    </Link>
  );
}

export function Related({ slug }: { slug: string }) {
  const list = related(slug);
  return (
    <section className="panel">
      <h3><Link2 size={15} /> Related topics</h3>
      {list.length ? (
        <ul className="related">
          {list.map(({ topic: o }) => (
            <li key={o.slug}>
              <Link href={topicHref(o)}>
                <strong>{o.title}</strong>
                <span className="dim small">{category(o.category)!.title} · {o.minutes} min</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">No other topics share concepts with this one yet.</p>
      )}
    </section>
  );
}

export function Grounded({ t }: { t: Topic }) {
  return (
    <section className="panel">
      <h3><BookMarked size={15} /> Grounded in</h3>
      <ul className="grounded small">
        {t.grounded.map((g) => (
          <li key={g.url}><a href={g.url} target="_blank" rel="noreferrer">{g.title}</a></li>
        ))}
      </ul>
      <p className="dim small">The diagrams are simulations and do not connect to Snowflake. Timings are illustrative.</p>
    </section>
  );
}

/** A paragraph of prose whose [[concept|label]] tokens become links to concept pages. */
export function Prose({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(CONCEPT_LINK)) {
    out.push(text.slice(last, m.index));
    const k = concept(m[1])!;
    out.push(<Link key={m.index} href={conceptHref(k)} className="concept-link" title={k.blurb}>{m[2] ?? k.title.toLowerCase()}</Link>);
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return <p>{out}</p>;
}
