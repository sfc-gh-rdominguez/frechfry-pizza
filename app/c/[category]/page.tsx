import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryIcon } from "@/components/chrome/CategoryIcon";
import { Item, Stagger } from "@/components/chrome/Motion";
import { TopicCard } from "@/components/chrome/Topic";
import { categories, category, conceptHref, conceptsInCategory, topicsForConcept, topicsInCategory, topicsVia } from "@/lib/content/graph";

type Props = { params: Promise<{ category: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => categories.map((c) => ({ category: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = category((await params).category);
  return { title: c?.title, description: c?.blurb };
}

export default async function CategoryPage({ params }: Props) {
  const c = category((await params).category);
  if (!c) notFound();
  const own = topicsInCategory(c.slug);
  const via = topicsVia(c.slug);
  return (
    <Stagger>
      <Item as="header" className="page-head">
        <span className="kicker"><CategoryIcon name={c.icon} size={13} /> Category</span>
        <h1>{c.title}</h1>
        <p className="lede">{c.blurb}</p>
      </Item>

      <Item><h2 className="section-title">Concepts</h2></Item>
      <Item>
        <ul className="concept-list">
          {conceptsInCategory(c.slug).map((k) => {
            const n = topicsForConcept(k.slug).length;
            return (
              <li key={k.slug}>
                <Link href={conceptHref(k)} className="card concept-card">
                  <strong>{k.title}</strong>
                  <span className="muted small">{k.blurb}</span>
                  <span className="dim small">{n} topic{n === 1 ? "" : "s"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Item>

      <Item><h2 className="section-title">Topics</h2></Item>
      {own.length ? (
        <div className="cards">{own.map((t) => <Item key={t.slug}><TopicCard t={t} /></Item>)}</div>
      ) : (
        <Item><p className="muted">No topics live here yet.</p></Item>
      )}

      {via.length > 0 && (
        <>
          <Item><h2 className="section-title">Also covered elsewhere</h2></Item>
          <Item><p className="muted small">Topics from other categories that use this one&apos;s concepts.</p></Item>
          <div className="cards">
            {via.map(({ topic, via: v }) => <Item key={topic.slug}><TopicCard t={topic} via={v.map((k) => k.title)} /></Item>)}
          </div>
        </>
      )}
    </Stagger>
  );
}
