import { ArrowLeft, ArrowRight, ChevronRight, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Item, Stagger } from "@/components/chrome/Motion";
import { Sidebar } from "@/components/chrome/Sidebar";
import { Grounded, PreviewBadges, Related } from "@/components/chrome/Topic";
import { body, category, categoryHref, domain, neighbours, topic, topicHref, topics } from "@/lib/content/graph";

type Props = { params: Promise<{ category: string; topic: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => topics.map((t) => ({ category: t.category, topic: t.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = topic((await params).topic);
  return { title: t?.title, description: t?.summary };
}

export default async function TopicPage({ params }: Props) {
  const p = await params;
  const t = topic(p.topic);
  const Body = body(p.topic);
  if (!t || !Body || t.category !== p.category) notFound();
  const home = category(t.category)!;
  const { prev, next } = neighbours(t.slug);
  const assumes = t.prereqs.map((s) => topic(s)!);

  return (
    <div className="with-sidebar">
      <Sidebar categorySlug={t.category} current={t.slug} />
      <article data-pagefind-body className="topic">
        {/* What this is and where it lives, for search results */}
        <span hidden data-pagefind-meta="kind:Topic" />
        <span hidden data-pagefind-meta={`where:${domain(home.domain)!.title} › ${home.title}`} />
        <Stagger className="topic-head">
          {/* One quiet line of context, so the title is the first thing read */}
          <Item className="topic-context small" data-pagefind-ignore>
            <span>{domain(home.domain)!.title}</span>
            <ChevronRight size={12} aria-hidden />
            <Link href={categoryHref(home)}>{home.title}</Link>
            <ChevronRight size={12} aria-hidden />
            <span>{t.minutes} min read</span>
            <span aria-hidden>·</span>
            <span>{t.level}</span>
            <PreviewBadges items={t.preview} />
          </Item>
          <Item as="header" className="topic-title"><h1>{t.title}</h1></Item>
          <Item><p className="lede">{t.summary}</p></Item>
          {assumes.length > 0 && (
            <Item className="assumes">
              <Info size={15} aria-hidden />
              <span>
                Builds on{" "}
                {assumes.map((a, i) => <span key={a.slug}><Link href={topicHref(a)}>{a.title}</Link>{i < assumes.length - 1 ? ", " : ""}</span>)}.
                {" "}Read {assumes.length === 1 ? "it" : "them"} first if the terms are new.
              </span>
            </Item>
          )}
        </Stagger>
        <div className="topic-body"><Body /></div>
        <nav className="pager" aria-label="Learning path">
          {next && (
            <Link href={topicHref(next)} className="pager-next">
              <span className="kicker">Up next</span>
              <strong>{next.title}</strong>
              <span className="muted">{next.summary}</span>
              <span className="go">Continue <ArrowRight size={15} /></span>
            </Link>
          )}
          {prev && <Link href={topicHref(prev)} className="pager-prev small"><ArrowLeft size={13} /> {prev.title}</Link>}
        </nav>
        <div className="topic-after">
          <Related slug={t.slug} />
          <Grounded t={t} />
        </div>
      </article>
    </div>
  );
}
