# The Turndown

Notes live here as one Markdown file per post. The hub’s name, subtitle,
URL, nav label, RSS title, and document title are a single config object
in `js/journal.js`. The current name is The Turndown, the subtitle is
The Hotel Luxury Supply Journal, and the slug is `/journal/`. Changing
that object is the change that ships. `/guides/` is a separate section.

This folder ships with this README only. Real notes are added as
`<slug>.md` files. Files named `README.md`, and files whose names start
with `_`, are not posts.

## Front matter

Every field is one line, `key: value`. The build rejects unknown fields,
bad dates, a missing photograph, and a description or document title
outside the lengths below.

```
---
title: Specifying a hotel slipper
description: 120–155 characters. This is the meta description and the card summary.
publishDate: 2026-01-15
slug: specifying-a-hotel-slipper
category: Slippers
tags:
  - slippers
image: assets/catalog/custom-waffle-knit-spa-slippers.webp
imageAlt: A sentence describing the existing photograph.
related:
  - /journal/another-note-slug/
author: Hotel Luxury Supply
updated: 2026-03-02
---
```

- `title` — the H1. Do not put the brand suffix in `title`.
- `seoTitle` — the document title, at most 60 characters, ending in `| Hotel Luxury Supply`. Required when `title` plus that suffix would be longer than 60. The build does not truncate a title.
- `description` — 120–155 characters.
- `publishDate` — `YYYY-MM-DD`. The note goes live at 07:00 America/New_York on that date (the same morning as the 12:05 UTC rebuild). `datePublished` in the page schema is that instant.
- `slug` — must match the filename. A mismatch fails the build.
- `tags` — optional list of short labels.
- `author` — `Hotel Luxury Supply`. The page credits the company, as an Organization, and never a person.
- `category` — a short label, such as Slippers or Hats.
- `image` — an existing photograph under `assets/catalog/` with a descriptive filename (several words, `.webp` or `.jpg`). No new files, and no generated images.
- `imageAlt` — what the photograph shows.
- `related` — optional list of other notes, as slugs or `/journal/<slug>/` paths.
- `updated` — optional `YYYY-MM-DD`, on or after `publishDate`.

The body may start with `# ` plus the same title. Use `##` for sections.
Internal links use the usual shorthands (`product:`, `category:`, `guide:`,
`for:`, `collection:`, `glossary:`, `page:`), plus `blog:<slug>` for
another note. A path written as `/journal/<slug>/` is left as plain text
until that note is published. A `blog:` shorthand resolves only when the
note is already published.

## When a note goes live

The build includes a note when its New York calendar date is before today,
or when it is today and the clock is 07:00 or later. A future note produces
no page, no card, no sitemap entry, no RSS item, no `llms.txt` line, no
`index.json` row, and no internal link. The site is rebuilt on a schedule;
that build is what publishes the note.

`BLOG_PREVIEW_ALL=1` includes every note, including future ones, so a
preview can be read before the date. It applies only when `CF_PAGES_BRANCH`
is set and, ignoring case, is not `main`, `master`, or `production`, and
the build is not a production context. Otherwise the build refuses it.

A related note, or an inline link to `/journal/<slug>/`, that is not
published yet is omitted. The related card is dropped. The inline link is
left as plain text, with no `<a>`. A slug that is not a note in this folder
fails the build.

The public URL is `/journal/<slug>/`, taken from the filename, and it does
not change when the title changes.

## Sitemap

Each published note is a URL in `sitemap.xml`. Its `<lastmod>` is
`publishDate`, or `updated` when that date is present and later.

## `/journal/index.json`

A JSON array of published notes, newest `publishDate` first. This is the
list a rebuild can read without parsing HTML.

```json
[
  {
    "url": "https://hotelluxurysupply.com/journal/example-note/",
    "slug": "example-note",
    "title": "Example note",
    "publishDate": "2026-04-01",
    "updated": null,
    "category": "Slippers"
  }
]
```

`url` is absolute. `updated` is the front-matter date, or `null` when the
note has not been revised. `category` is the label from the front matter.

## RSS

`/journal/rss.xml` is an RSS 2.0 feed. The channel title comes from
`js/journal.js` (currently “The Turndown — The Hotel Luxury Supply Journal”).
The hub links it with `<link rel="alternate">`.

## The hub

`/journal/` lists published notes, newest first, with a category filter.
The filter controls are links: the hub URL shows every note, and
`?category=<slug>` selects one. They work as navigation without JavaScript.
A short script on the hub reflects the query in `aria-pressed` and hides
the other cards when JavaScript runs.
