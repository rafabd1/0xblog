# 0xblog

A small static blog for short notes and writeups. Plain HTML and CSS, with a tiny Node build script for Markdown posts. No client framework, accounts, or analytics.

## Run locally

```sh
npm install
npm run dev
```

The local preview includes one sample note. It is never included in `npm run build`.

## Write a post

Add a Markdown file to `posts/` with this header:

```md
---
title: A short title
date: 2026-12-15
summary: One sentence for the index.
---

Your text here.
```

The filename becomes the URL slug. Run `npm run build` to generate `dist/`. Files in `public/` are copied as they are. The generated site can be hosted as static files. Set `SITE_URL` at build time if you need absolute links in the RSS feed.
