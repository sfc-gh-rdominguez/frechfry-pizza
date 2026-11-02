import { Hash } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryIcon } from "@/components/chrome/CategoryIcon";
import { Item, Stagger } from "@/components/chrome/Motion";
import { TopicCard } from "@/components/chrome/Topic";
import { category, categoryHref, concept, conceptHref, concepts, conceptsInCategory, topicsForConcept } from "@/lib/content/graph";

type Props = { params: Promise<{ concept: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => concepts.map((c) => ({ concept: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = concept((await params).concept);
  return { title: c?.title, description: c?.blurb };
}

export default async function ConceptPage({ params }: Props) {
  const c = concept((await params).concept);
  if (!c) notFound();
  const home = category(c.category)!;
  const list = topicsForConcept(c.slug);
  const siblings = conceptsInCategory(c.category).filter((k) => k.slug !== c.slug);
  return (
    <div data-pagefind-body>
    <span hidden data-pagefind-meta="kind:Concept" />
    <span hidden data-pagefind-meta={`where:${home.title}`} />
    <Stagger>
      <Item as="header" className="page-head">
        <span className="kicker" data-pagefind-ignore><Hash size={13} /> Concept in <Link href={categoryHref(home)}><CategoryIcon name={home.icon} size={12} /> {home.title}</Link></span>
        <h1>{c.title}</h1>
        <p className="lede">{c.blurb}</p>
        {c.definition && <p className="definition">{c.definition}</p>}
        {c.doc && <p className="small"><a href={c.doc.url} target="_blank" rel="noreferrer">{c.doc.title}</a> <span className="dim">· Snowflake documentation</span></p>}
      </Item>
      <Item><h2 className="section-title">Appears in</h2></Item>
      {list.length ? (
        <div className="cards">
          {list.map((t) => <Item key={t.slug}><TopicCard t={t} /></Item>)}
        </div>
      ) : (
        <Item><p className="muted">No topics use this concept yet.</p></Item>
      )}
      {siblings.length > 0 && (
        <>
          <Item><h2 className="section-title">More in {home.title}</h2></Item>
          <Item>
            <ul className="chips">
              {siblings.map((k) => <li key={k.slug}><Link className="chip" href={conceptHref(k)}><Hash size={12} />{k.title}</Link></li>)}
            </ul>
          </Item>
        </>
      )}
    </Stagger>
    </div>
  );
}
