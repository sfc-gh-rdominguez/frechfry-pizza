# Snowflake, visually

Snowflake concepts explained with narrated, step-by-step animations. There's no Snowflake underneath: every
diagram is a deterministic, scripted simulation that runs in the browser.

```sh
just install
just dev      # http://localhost:3000, with search and downloads working
just check    # type-check, unit tests, production build
just serve    # build, then the production server on $PORT (default 8080)
just e2e [topic…]  # scrolls every beat; checks text fit, downloads and mobile; fails on console errors
just nav      # route transitions, sidebar, rail, mobile sheets, reduced motion
just fit <topic…>  # text-fit check only, against `just dev`, while editing scenes
just stale [days]  # topics whose grounding docs were read more than N days ago
just warm [base] [scene…]  # pre-render every scene's downloads on a running server
```

## How it fits together

- **Category** (`content/categories.ts`): where a topic lives, such as *Interactive Analytics*.
- **Concept** (`content/concepts.ts`): a tag owned by one category, such as *CDC* under *Ingestion*. A concept page
  lists every topic that uses it, wherever that topic lives, and a category page lists topics from elsewhere that
  use its concepts.
- **Learning path**: each topic has an `order` and `prereqs`; category pages list topics in order, and topic pages
  link to the previous and next step and show what they assume.
- **Search**: `app/pagefind/[...path]` builds a Pagefind index in memory from the server's own pages (only
  content marked `data-pagefind-body`), so it works under `next dev` too. Development rebuilds it once a minute.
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

Each scene has a Download menu (GIF and MP4). Files are rendered on request by `app/api/downloads/[scene]`: it
opens `/capture/<scene>/` in headless Chrome, records it playing every beat in order, and encodes it with ffmpeg
(`lib/render/record.ts`). The first request for a scene takes about 20 seconds; the result is cached in
`.cache/downloads/` under the scene's content version (`content/scene-versions.ts`, generated from the scene's
files and the shared engine), so later requests are instant and a changed scene is re-rendered. At most two
renders run at once, and identical requests share one render. Nothing is committed.

Chrome and ffmpeg come from npm (`@sparticuz/chromium`, `@ffmpeg-installer/ffmpeg`), since Snowflake App Runtime
installs only npm and PyPI packages; a local Chrome (or `CHROME_PATH`) is used when present. The cache doesn't
survive a restart or redeploy, so run `just warm <url>` afterwards to pre-render every scene.

## Adding a topic

```sh
just new-topic ingestion snowpipe-basics "Snowpipe Basics"
```

That writes a meta file, an MDX body and a stub scene. Registries are generated from the topic folders
(`scripts/gen-registry.ts` runs before dev, build, test and typecheck), so there is nothing to register by hand.
The full authoring rules (style, accuracy, engine and actor APIs, verification) are in `.planning/AUTHORING.md`. Check every claim against current Snowflake docs, and list them in `grounded` with the
date you read them.
