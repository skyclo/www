# skyclo.dev

My personal site built with Next.js and Tailwind and running on a Cloudflare Worker.

## Requirements

Node 26.13.1 (see `.node-version`).

```sh
npm install
```

## Development

```sh
npm run dev
```

Opens on [localhost:3000](http://localhost:3000). The terminal's boot sequence only plays again
after 10 minutes away, so add `?boot` to the URL to see it on demand.

`npm run typecheck` and `npm run format` do what they say.

## Content

Everything the site shows comes from `content/`.

- `content/site.ts` has the name, tagline, about text, projects, resume rows and contact links. It
  also lists the blog posts, in the order they show up.
- `content/posts/*.md` are the blog posts. Posts only show up once it's listed in `site.ts` as
  `{ slug: "file-name" }`. Posts hosted somewhere else go in the same list as
  `{ date, title, url }`.

Each post starts with front matter:

```md
---
title: Post title
date: 2026-11-15
tags: example, markdown
---
```

The Markdown is a small subset (`#` to `######` headings, paragraphs, `-` or `*` lists, `>` quotes,
fenced code blocks, and inline `**bold**`, `` `code` `` and `[links](https://...)`). Anything else
shows up as plain text.

## Preview on workerd

```sh
npm run preview
```

Builds with OpenNext and serves the Worker locally on [localhost:8787](http://localhost:8787), which
is closer to production than `npm run dev`. The share images pull fonts from Google Fonts at build
time, a network connection is required.

## Deploy

```sh
npm run deploy
```

Or push to `main` and let Workers Builds deploy it. The Worker is `skyclo-www` (see
`wrangler.jsonc`).
