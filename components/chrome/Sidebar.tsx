import { outlines } from "@/content/outlines";
import { category, categoryHref, topicHref, topicsInCategory } from "@/lib/content/graph";
import { SidebarNav, type NavTopic } from "./SidebarNav";

// The docs-style sidebar: a category's learning path, with the open topic
// expanded into its sections. Built here on the server so the client island
// gets plain data, not the content graph (which pulls in every MDX body).

export function Sidebar({ categorySlug, current }: { categorySlug: string; current?: string }) {
  const home = category(categorySlug)!;
  const items: NavTopic[] = topicsInCategory(categorySlug).map((t, i) => ({
    slug: t.slug,
    n: i + 1,
    title: t.title,
    href: topicHref(t),
    minutes: t.minutes,
    sections: outlines[t.slug] ?? [],
  }));
  return <SidebarNav title={home.title} href={categoryHref(home)} items={items} current={current} />;
}
