import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { categories } from "@/content/categories";
import { concepts } from "@/content/concepts";

// Every link from one topic to another page of the site must land somewhere:
// a topic, a category or a concept page, optionally with a #section.

// Read from the registries and topic metas directly: the content graph imports
// every MDX body, which the test runner doesn't compile.
const metas = Object.values(import.meta.glob<{ meta: { slug: string; category: string } }>("../../content/topics/*/meta.ts", { eager: true })).map((m) => m.meta);
const pages = new Set([
  "/",
  ...metas.map((t) => `/c/${t.category}/${t.slug}/`),
  ...categories.map((c) => `/c/${c.slug}/`),
  ...concepts.map((c) => `/concepts/${c.slug}/`),
]);
const root = "content/topics";

describe("internal links in topic prose", () => {
  for (const slug of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
    it(slug, () => {
      const mdx = readFileSync(join(root, slug, "index.mdx"), "utf8");
      const broken = [...mdx.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]).filter((href) => !pages.has(href.split("#")[0]));
      expect(broken).toEqual([]);
    });
  }
});
