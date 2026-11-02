# Visual guide to Snowflake concepts

default:
    @just --list

# Install dependencies
install:
    bun install

# Dev server with hot reload (http://localhost:3000)
dev:
    bun run dev

# Production build (.next/)
build:
    bun run build

# Build, then run the production server on $PORT (default 8080)
serve: build
    bun run start

# Type-check, unit-test, then build
check:
    bun run typecheck
    bun run test
    bun run build

# Screenshot every scene beat and mobile; fails on console errors, wrong beats, or text that doesn't fit its box
e2e *topics: build
    #!/usr/bin/env bash
    set -euo pipefail
    PORT=4310 bun run start >/tmp/frechfry-4310.log 2>&1 & pid=$!
    trap 'kill $pid' EXIT
    until curl -sf -o /dev/null http://localhost:4310/; do sleep 0.5; done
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
    PORT=4312 bun run start >/tmp/frechfry-4312.log 2>&1 & pid=$!
    trap 'kill $pid' EXIT
    until curl -sf -o /dev/null http://localhost:4312/; do sleep 0.5; done
    dir=/tmp/vgs-nav-$(date +%s); mkdir -p "$dir"
    bun tests/e2e/nav.ts http://localhost:4312 "$dir"

# Fill the download cache for every scene (or the ones named) on a running server: just warm http://localhost:8080
warm base="http://localhost:8080" *scenes:
    bun scripts/warm.ts {{base}} {{scenes}}

# Scaffold a new topic: just new-topic interactive-analytics my-topic "My Topic"
new-topic category slug title:
    bun scripts/new-topic.ts {{category}} {{slug}} "{{title}}"

# Topics whose grounding docs were read more than N days ago
stale days="60":
    bun run gen && bun scripts/stale.ts {{days}}
