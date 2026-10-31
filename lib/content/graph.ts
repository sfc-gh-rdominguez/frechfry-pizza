import type { ComponentType } from "react";
import { categories as rawCategories } from "@/content/categories";
import { domains as rawDomains } from "@/content/domains";
import { concepts as rawConcepts } from "@/content/concepts";
import { topics as rawTopics } from "@/content/topics";
import { Category, Concept, Domain, Topic } from "./schema";

// Validates every registry at build time and links them up: concept → topics,
// topic → related topics (by shared concepts), category → the topics that live
// there and the ones that only pass through via a concept. A bad slug fails the
// build instead of shipping a dead link.

export type { Category, Concept, Domain, Topic };

export const domains = rawDomains.map((d) => Domain.parse(d)).sort((a, b) => a.order - b.order);

export const categories = rawCategories.map((c) => Category.parse(c)).sort((a, b) => a.order - b.order);
export const concepts = rawConcepts.map((c) => Concept.parse(c));
const entries = rawTopics.map((t) => ({ meta: Topic.parse(t.meta), Body: t.Body }));
export const topics = entries.map((e) => e.meta);

const domainSlugs = new Set(domains.map((d) => d.slug));
for (const c of categories) {
  if (!domainSlugs.has(c.domain)) throw new Error(`Category ${c.slug}: unknown domain "${c.domain}"`);
}
const categorySlugs = new Set(categories.map((c) => c.slug));
const conceptSlugs = new Set(concepts.map((c) => c.slug));
/** A concept link in prose: [[concept-slug]] or [[concept-slug|label]]. */
export const CONCEPT_LINK = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g;
for (const c of categories) {
  for (const para of c.intro) {
    for (const [, ref] of para.matchAll(CONCEPT_LINK)) if (!conceptSlugs.has(ref)) throw new Error(`Category ${c.slug}: intro links unknown concept "${ref}"`);
  }
}
for (const c of concepts) {
  if (!categorySlugs.has(c.category)) throw new Error(`Concept ${c.slug}: unknown category "${c.category}"`);
}
const topicSlugs = new Set(topics.map((t) => t.slug));
for (const t of topics) {
  if (!categorySlugs.has(t.category)) throw new Error(`Topic ${t.slug}: unknown category "${t.category}"`);
  for (const c of t.concepts) if (!conceptSlugs.has(c)) throw new Error(`Topic ${t.slug}: unknown concept "${c}"`);
  for (const p of t.prereqs) if (!topicSlugs.has(p)) throw new Error(`Topic ${t.slug}: unknown prerequisite "${p}"`);
}
for (const c of categories) {
  const orders = topics.filter((t) => t.category === c.slug).map((t) => t.order);
  if (new Set(orders).size !== orders.length) throw new Error(`Category ${c.slug}: two topics share an order`);
}

export const domain = (slug: string) => domains.find((d) => d.slug === slug);
export const categoriesInDomain = (slug: string) => categories.filter((c) => c.domain === slug);
export const category = (slug: string) => categories.find((c) => c.slug === slug);
export const concept = (slug: string) => concepts.find((c) => c.slug === slug);
export const topic = (slug: string) => topics.find((t) => t.slug === slug);
export const body = (slug: string): ComponentType | undefined => entries.find((e) => e.meta.slug === slug)?.Body;

export const topicHref = (t: Topic) => `/c/${t.category}/${t.slug}/`;
export const conceptHref = (c: Concept | string) => `/concepts/${typeof c === "string" ? c : c.slug}/`;
export const categoryHref = (c: Category | string) => `/c/${typeof c === "string" ? c : c.slug}/`;

export const topicsForConcept = (slug: string) => topics.filter((t) => t.concepts.includes(slug));
export const conceptsInCategory = (slug: string) => concepts.filter((c) => c.category === slug);
/** A category's topics in learning-path order. */
export const topicsInCategory = (slug: string) => topics.filter((t) => t.category === slug).sort((a, b) => a.order - b.order);

/** The topics before and after this one in its category's path. */
export function neighbours(slug: string): { prev?: Topic; next?: Topic } {
  const t = topic(slug);
  if (!t) return {};
  const path = topicsInCategory(t.category);
  const i = path.findIndex((x) => x.slug === slug);
  return { prev: path[i - 1], next: path[i + 1] };
}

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
