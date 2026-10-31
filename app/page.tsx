import Link from "next/link";
import { CategoryIcon } from "@/components/chrome/CategoryIcon";
import { Item, Stagger } from "@/components/chrome/Motion";
import { TopicCard } from "@/components/chrome/Topic";
import { categories, categoryHref, conceptsInCategory, topicsForConcept, topicsInCategory, topicsVia } from "@/lib/content/graph";

export default function Home() {
  // The first step of the first category's learning path
  const featured = topicsInCategory(categories[0].slug)[0];
  return (
    <Stagger>
      <Item as="header" className="hero-block">
        <h1>Snowflake concepts, illustrated</h1>
        <p className="lede">Each topic explains a concept in short sections. As you read a section, the diagram beside it shows the corresponding step.</p>
      </Item>
      {featured && (
        <Item className="featured">
          <span className="kicker">Featured topic</span>
          <TopicCard t={featured} />
        </Item>
      )}
      <Item as="header"><h2 className="section-title">Categories</h2></Item>
      <div className="cards">
        {categories.map((c) => {
          const own = topicsInCategory(c.slug).length;
          const via = topicsVia(c.slug).length;
          return (
            <Item key={c.slug}>
              <Link href={categoryHref(c)} className="card category-card">
                <span className="category-icon"><CategoryIcon name={c.icon} /></span>
                <strong>{c.title}</strong>
                <span className="muted small">{c.blurb}</span>
                <span className="dim small">
                  {own} topic{own === 1 ? "" : "s"}{via ? ` · ${via} more via its concepts` : ""} · {conceptsInCategory(c.slug).length} concepts
                </span>
                <span className="mini-chips">
                  {conceptsInCategory(c.slug).map((k) => (
                    <span key={k.slug} className="mini-chip">{k.title} <b>{topicsForConcept(k.slug).length}</b></span>
                  ))}
                </span>
              </Link>
            </Item>
          );
        })}
      </div>
    </Stagger>
  );
}
