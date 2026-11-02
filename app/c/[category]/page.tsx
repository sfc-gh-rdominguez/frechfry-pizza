import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryIcon } from "@/components/chrome/CategoryIcon";
import { Item, Stagger } from "@/components/chrome/Motion";
import { Sidebar } from "@/components/chrome/Sidebar";
import { Prose } from "@/components/chrome/Topic";
import { categories, category, domain, topicHref, topicsInCategory, topicsVia } from "@/lib/content/graph";

type Props = { params: Promise<{ category: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => categories.map((c) => ({ category: c.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = category((await params).category);
  return { title: c?.title, description: c?.blurb };
}

// A category's front page is an introduction, not an index: what the category
// is about and where it sits in Snowflake. The sidebar is the index.
export default async function CategoryPage({ params }: Props) {
  const c = category((await params).category);
  if (!c) notFound();
  const own = topicsInCategory(c.slug);
  const first = own[0];
  // Categories with no topics of their own yet: point at the ones that use their concepts
  const via = own.length ? [] : topicsVia(c.slug);

  const page = (
    <div data-pagefind-body className="category">
      <span hidden data-pagefind-meta="kind:Category" />
      <span hidden data-pagefind-meta={`where:${domain(c.domain)!.title}`} />
      <Stagger>
        <Item as="header" className="page-head">
          <span className="kicker"><CategoryIcon name={c.icon} size={13} /> {domain(c.domain)!.title} · Category</span>
          <h1>{c.title}</h1>
          <p className="lede">{c.blurb}</p>
        </Item>
        <Item className="intro">{c.intro.map((p, i) => <Prose key={i} text={p} />)}</Item>
        {first && (
          <Item>
            <Link href={topicHref(first)} className="pager-next start">
              <span className="kicker">Start here · {own.length} topics</span>
              <strong>{first.title}</strong>
              <span className="muted">{first.summary}</span>
              <span className="go">Begin <ArrowRight size={15} /></span>
            </Link>
          </Item>
        )}
        {via.length > 0 && (
          <Item className="intro">
            <p className="dim">
              No topics live here yet. These cover its concepts from other categories:{" "}
              {via.map(({ topic: t }, i) => <span key={t.slug}><Link href={topicHref(t)}>{t.title}</Link>{i < via.length - 1 ? ", " : "."}</span>)}
            </p>
          </Item>
        )}
      </Stagger>
    </div>
  );

  return own.length ? <div className="with-sidebar"><Sidebar categorySlug={c.slug} />{page}</div> : page;
}
