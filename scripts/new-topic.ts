// Scaffolds a topic: meta, an MDX body with one companion, and a stub scene.
// Usage: bun scripts/new-topic.ts <category> <slug> "<Title>"
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [category, slug, title] = process.argv.slice(2);
const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;
if (!category || !slug || !title || !kebab.test(category) || !kebab.test(slug)) {
  console.error('Usage: bun scripts/new-topic.ts <category> <slug> "<Title>"  (category and slug in kebab-case)');
  process.exit(1);
}
const dir = join("content/topics", slug);
if (existsSync(dir)) { console.error(`${dir} already exists`); process.exit(1); }
mkdirSync(join(dir, "scenes"), { recursive: true });

const ident = slug.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const scene = `${slug}-intro`;
const today = new Date().toISOString().slice(0, 10);

writeFileSync(join(dir, "meta.ts"), `import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "${slug}",
  title: "${title}",
  category: "${category}",
  concepts: ["TODO"],
  summary: "TODO: two sentences on what the reader will understand.",
  level: "intro",
  minutes: 5,
  preview: [],
  grounded: [{ title: "TODO", url: "https://docs.snowflake.com/", read: "${today}" }],
} satisfies Topic;
`);

writeFileSync(join(dir, "scenes", "intro.tsx"), `import { Database, Radio } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

type S = Base & { arrived: boolean };

export default defineScene<S>({
  id: "${scene}",
  title: "${title}: the shape of it",
  seed: 1,
  grid: { cols: 12, rows: 5 },
  init: () => ({ arrived: false }),
  actors: {
    source: { at: [0, 1.5, 3, 2], view: () => <Node icon={Radio} title="Source" /> },
    target: { at: [9, 1.5, 3, 2], view: (s) => <Node icon={Database} title="Target" status={s.arrived ? { label: "arrived", tone: "green" } : undefined} /> },
  },
  wires: [{ from: "source", to: "target" }],
  beats: [
    {
      id: "send",
      label: "Send",
      caption: "Something leaves the source and arrives at the target.",
      run: ({ send }) => send("source", "target", "row", { arrive: (s) => { s.arrived = true; s.nods = ["target"]; } }),
    },
  ],
});
`);

writeFileSync(join(dir, "scenes", "index.ts"), `import intro from "./intro";

export const scenes = { "${scene}": intro };
`);

writeFileSync(join(dir, "index.mdx"), `import { Beat, Companion } from "@/components/companion/Companion";

<Companion scene="${scene}" n={1} title="TODO: first companion">

<Beat at="send">

TODO: the narrative for this beat.

</Beat>

</Companion>
`);

console.log(`Created ${dir}. Register it in two places:

  content/topics/index.ts
    import ${ident} from "./${slug}/index.mdx";
    import { meta as ${ident}Meta } from "./${slug}/meta";
    { meta: ${ident}Meta, Body: ${ident} },

  content/scenes.ts
    import { scenes as ${ident} } from "./topics/${slug}/scenes";
    ...(${ident} as unknown as Record<string, SceneSpec<Base>>),

Then fill in the TODOs (concepts must exist in content/concepts.ts) and run \`just check\`.`);
