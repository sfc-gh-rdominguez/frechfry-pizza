import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "lowercase-kebab-case");

export const Domain = z.object({
  slug,
  title: z.string(),
  blurb: z.string(),
  order: z.number(),
});

export const Category = z.object({
  slug,
  domain: slug,
  title: z.string(),
  blurb: z.string(),
  icon: z.string(),
  order: z.number(),
  /** Paragraphs for the category page: what it covers, then where it sits in Snowflake. [[concept-slug]] links a concept. */
  intro: z.array(z.string()).min(1),
});

export const Concept = z.object({
  slug,
  title: z.string(),
  category: slug,
  blurb: z.string(),
  /** A paragraph for the concept page. */
  definition: z.string().optional(),
  doc: z.object({ title: z.string(), url: z.url() }).optional(),
});

export const Topic = z.object({
  slug,
  title: z.string(),
  category: slug,
  /** Position in the category's learning path. */
  order: z.number(),
  /** Topics a reader should know first. */
  prereqs: z.array(slug).default([]),
  concepts: z.array(slug).min(1),
  summary: z.string(),
  level: z.enum(["intro", "intermediate", "advanced"]),
  minutes: z.number(),
  /** Preview (not yet GA) Snowflake features the topic depends on. Not a list of subjects covered. */
  preview: z.array(z.enum(["Interactive streaming", "Interactive CDC"])).default([]),
  grounded: z.array(z.object({ title: z.string(), url: z.url(), read: z.iso.date() })).min(1),
});

export type Domain = z.infer<typeof Domain>;
export type Category = z.infer<typeof Category>;
export type Concept = z.infer<typeof Concept>;
export type Topic = z.infer<typeof Topic>;
