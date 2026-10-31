import type { ComponentType } from "react";
import { categories as rawCategories } from "@/content/categories";
import { concepts as rawConcepts } from "@/content/concepts";
import { topics as rawTopics } from "@/content/topics";
import { Category, Concept, Topic } from "./schema";

// Validates every registry at build time and links them up: concept → topics,
// topic → related topics (by shared concepts), category → the topics that live
// there and the ones that only pass through via a concept. A bad slug fails the
// build instead of shipping a dead link.

export type { Category, Concept, Topic };

export const categories = rawCategories.map((c) => Category.parse(c)).sort((a, b) => a.order - b.order);
export const concepts = rawConcepts.map((c) => Concept.parse(c));
const entries = rawTopics.map((t) => ({ meta: Topic.parse(t.meta), Body: t.Body }));
export const topics = entries.map((e) => e.meta);

const categorySlugs = new Set(categories.map((c) => c.slug));
const conceptSlugs = new Set(concepts.map((c) => c.slug));
for (const c of concepts) {
  if (!categorySlugs.has(c.category)) throw new Error(`Concept ${c.slug}: unknown category "${c.category}"`);
}
for (const t of topics) {
  if (!categorySlugs.has(t.category)) throw new Error(`Topic ${t.slug}: unknown category "${t.category}"`);
  for (const c of t.concepts) if (!conceptSlugs.has(c)) throw new Error(`Topic ${t.slug}: unknown concept "${c}"`);
}

export const category = (slug: string) => categories.find((c) => c.slug === slug);
export const concept = (slug: string) => concepts.find((c) => c.slug === slug);
export const topic = (slug: string) => topics.find((t) => t.slug === slug);
export const body = (slug: string): ComponentType | undefined => entries.find((e) => e.meta.slug === slug)?.Body;

export const topicHref = (t: Topic) => `/c/${t.category}/${t.slug}/`;
export const conceptHref = (c: Concept | string) => `/concepts/${typeof c === "string" ? c : c.slug}/`;
export const categoryHref = (c: Category | string) => `/c/${typeof c === "string" ? c : c.slug}/`;

export const topicsForConcept = (slug: string) => topics.filter((t) => t.concepts.includes(slug));
export const conceptsInCategory = (slug: string) => concepts.filter((c) => c.category === slug);
export const topicsInCategory = (slug: string) => topics.filter((t) => t.category === slug);

/** Topics that live elsewhere but use one of this category's concepts. */
export function topicsVia(categorySlug: string): { topic: Topic; via: Concept[] }[] {
  const mine = conceptsInCategory(categorySlug);
  return topics
    .filter((t) => t.category !== categorySlug)
    .map((t) => ({ topic: t, via: mine.filter((c) => t.concepts.includes(c.slug)) }))
    .filter((x) => x.via.length > 0);
}

/** Other topics, most shared concepts first. */
export function related(slug: string): { topic: Topic; shared: number }[] {
  const t = topic(slug);
  if (!t) return [];
  return topics
    .filter((o) => o.slug !== slug)
    .map((o) => ({ topic: o, shared: o.concepts.filter((c) => t.concepts.includes(c)).length }))
    .filter((x) => x.shared > 0)
    .sort((a, b) => b.shared - a.shared);
}
