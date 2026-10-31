import { ChevronRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Item, Stagger } from "@/components/chrome/Motion";
import { Grounded, PreviewBadges, Related } from "@/components/chrome/Topic";
import { body, category, categoryHref, topic, topics } from "@/lib/content/graph";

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

  return (
    <article>
      <Stagger className="topic-head">
        <Item className="crumbs small">
          <Link href={categoryHref(home)}>{home.title}</Link> <ChevronRight size={12} /> <span className="dim">{t.title}</span>
        </Item>
        <Item as="header" className="topic-title"><h1>{t.title}</h1></Item>
        <Item><p className="lede">{t.summary}</p></Item>
        <Item className="topic-meta small">
          <span className="dim"><Clock size={13} /> {t.minutes} min · {t.level}</span>
          <PreviewBadges items={t.preview} />
        </Item>
      </Stagger>
      <div className="topic-body"><Body /></div>
      <div className="topic-after">
        <Related slug={t.slug} />
        <Grounded t={t} />
      </div>
    </article>
  );
}
