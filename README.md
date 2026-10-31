# Snowflake, visually

Snowflake concepts explained with narrated, step-by-step animations. There's no Snowflake underneath: every
diagram is a deterministic, scripted simulation that runs in the browser.

```sh
just install
just dev      # http://localhost:3000
just check    # type-check, unit tests, static build into out/
just e2e [topic…]  # scrolls every beat, checks downloads and mobile; fails on console errors
just stale [days]  # topics whose grounding docs were read more than N days ago
just downloads [scene…]  # record scenes to GIF + MP4 (needs Chrome and ffmpeg), then rebuild
```

## How it fits together

- **Category** (`content/categories.ts`): where a topic lives, such as *Interactive Analytics*.
- **Concept** (`content/concepts.ts`): a tag owned by one category, such as *CDC* under *Ingestion*. A concept page
  lists every topic that uses it, wherever that topic lives, and a category page lists topics from elsewhere that
  use its concepts.
- **Learning path**: each topic has an `order` and `prereqs`; category pages list topics in order, and topic pages
  link to the previous and next step and show what they assume.
- **Search**: a Pagefind index is built after `next build` from pages marked `data-pagefind-body`.
- **Topic** (`content/topics/<slug>/`): one page, made of `meta.ts` (validated by `lib/content/schema.ts`), an
  `index.mdx` body, and its `scenes/`.
- **Companion**: one `<Companion scene="…">` in the MDX, made of `<Beat at="…">` prose blocks paired with a sticky
  scene. Scrolling a beat to the middle of the screen plays it; clicking a beat replays it.
- **Scene** (`defineScene` in `lib/engine/scene.ts`): actors on a grid, wires between them, and beats that script
  what happens. `compile()` runs the script once from a seed into frames, so seeking and replaying always land on
  the same state. Domain logic lives in pure simulators in `lib/sims/`, and the drawing lives in shared actors in
  `components/actors/`.

Bad references (an unknown concept, category or beat id) fail the build.

## Downloads

Each scene has a Download menu (GIF and MP4) once it has been recorded. `just downloads` builds the site, opens
`/capture/<scene>/` in headless Chrome, records it playing every beat in order, and encodes the result with
ffmpeg into `public/downloads/`. It also writes `content/downloads.json`, which the menu reads. Re-run it after
changing a scene or its captions, since the files are generated at build time rather than on request.

## Adding a topic

```sh
just new-topic ingestion snowpipe-basics "Snowpipe Basics"
```

That writes a meta file, an MDX body and a stub scene. Registries are generated from the topic folders
(`scripts/gen-registry.ts` runs before dev, build, test and typecheck), so there is nothing to register by hand.
The full authoring rules (style, accuracy, engine and actor APIs, verification) are in `.planning/AUTHORING.md`. Check every claim against current Snowflake docs, and list them in `grounded` with the
date you read them.
