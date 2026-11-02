# Visual guide to Snowflake concepts

default:
    @just --list

# Install dependencies
install:
    bun install

# Dev server with hot reload (http://localhost:3000)
dev:
    bun run dev

# Static export into out/
build:
    bun run build

# Serve the static export
serve: build
    bunx serve out

# Type-check, unit-test, then build
check:
    bun run typecheck
    bun run test
    bun run build

# Screenshot every scene beat and mobile; fails on console errors, wrong beats, or text that doesn't fit its box
e2e *topics: build
    #!/usr/bin/env bash
    set -euo pipefail
    bunx serve out -l 4310 >/dev/null 2>&1 & pid=$!
    trap 'kill $pid' EXIT
    sleep 2
    true
    bun tests/e2e/shots.ts http://localhost:4310 /tmp/vgs-$(date +%s) {{topics}}

# Text-fit check against the dev server while editing scenes: just fit <slug>…  (run `just dev` first)
fit +topics:
    bun tests/e2e/fit-check.ts http://localhost:3000 {{topics}}

# Contact sheets of the last beat of every scene from the latest `just e2e` run (or the slugs given)
sheets *topics:
    bun tests/e2e/sheets.ts $(ls -dt /tmp/vgs-[0-9]* | head -1) {{topics}}

# Route transitions, sidebar tracking, mobile contents sheet, reduced motion
nav: build
    #!/usr/bin/env bash
    set -euo pipefail
    bunx serve out -l 4312 >/dev/null 2>&1 & pid=$!
    trap 'kill $pid' EXIT
    sleep 2
    dir=/tmp/vgs-nav-$(date +%s); mkdir -p "$dir"
    bun tests/e2e/nav.ts http://localhost:4312 "$dir"

# Record every scene (or the ones named) to GIF + MP4 for the Download menu, then rebuild
downloads *scenes: build
    #!/usr/bin/env bash
    set -euo pipefail
    bunx serve out -l 4311 >/dev/null 2>&1 & pid=$!
    trap 'kill $pid' EXIT
    sleep 2
    bun scripts/capture.ts http://localhost:4311 {{scenes}}
    bun run build

# Scaffold a new topic: just new-topic interactive-analytics my-topic "My Topic"
new-topic category slug title:
    bun scripts/new-topic.ts {{category}} {{slug}} "{{title}}"

# Topics whose grounding docs were read more than N days ago
stale days="60":
    bun run gen && bun scripts/stale.ts {{days}}
