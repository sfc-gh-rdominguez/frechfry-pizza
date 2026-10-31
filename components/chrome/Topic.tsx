import { ArrowRight, BookMarked, FlaskConical, Link2 } from "lucide-react";
import Link from "next/link";
import { category, related, topicHref, type Topic } from "@/lib/content/graph";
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
      <span className="kicker"><CategoryIcon name={home.icon} size={13} /> {home.title}</span>
      <strong className="topic-card-title">{t.title}</strong>
      <span className="muted small">{t.summary}</span>
      <span className="topic-card-foot small">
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
        <div className="cards">{list.map(({ topic }) => <TopicCard key={topic.slug} t={topic} />)}</div>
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
