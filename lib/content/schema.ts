import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "lowercase-kebab-case");

export const Category = z.object({
  slug,
  title: z.string(),
  blurb: z.string(),
  icon: z.string(),
  order: z.number(),
});

export const Concept = z.object({
  slug,
  title: z.string(),
  category: slug,
  blurb: z.string(),
});

export const Topic = z.object({
  slug,
  title: z.string(),
  category: slug,
  concepts: z.array(slug).min(1),
  summary: z.string(),
  level: z.enum(["intro", "intermediate", "advanced"]),
  minutes: z.number(),
  preview: z.array(z.string()).default([]),
  grounded: z.array(z.object({ title: z.string(), url: z.url(), read: z.iso.date() })).min(1),
});

export type Category = z.infer<typeof Category>;
export type Concept = z.infer<typeof Concept>;
export type Topic = z.infer<typeof Topic>;
