import { readFile, readdir, mkdir, rm, cp, writeFile } from 'node:fs/promises'
import { resolve, join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { marked } from 'marked'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const output = join(root, 'dist')
const preview = process.argv.includes('--preview')
const siteUrl = (process.env.SITE_URL || 'https://example.invalid').replace(/\/$/, '')
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

function readPost(source, filename) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!match) throw new Error(`Missing post header in ${filename}`)
  const meta = Object.fromEntries(match[1].split(/\r?\n/).filter(Boolean).map(line => {
    const separator = line.indexOf(':')
    if (separator < 1) throw new Error(`Invalid post header in ${filename}`)
    return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()]
  }))
  if (!meta.title || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date) || !meta.summary) throw new Error(`Post needs title, date and summary in ${filename}`)
  const slug = basename(filename, '.md')
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`Invalid post filename ${filename}`)
  return { ...meta, slug, body: match[2] }
}

async function loadPosts() {
  const directory = join(root, 'posts')
  const files = (await readdir(directory)).filter(name => name.endsWith('.md'))
  if (preview) files.push('../examples/paper-screens.md')
  const posts = await Promise.all(files.map(async filename => readPost(await readFile(join(directory, filename), 'utf8'), filename)))
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}

function shell(title, description, content, current) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <meta name="description" content="${escape(description)}">
  <title>${escape(title)}</title>
  <link rel="icon" href="/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/site.css">
  <link rel="alternate" type="application/rss+xml" title="0xblog RSS" href="/rss.xml">
  <script>try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'light'}catch{}</script>
</head>
<body>
  <header class="masthead wrap">
    <div class="masthead-inner">
      <a class="brand" href="/" aria-label="0xblog home"><img class="brand-mark" src="/icon.svg" width="32" height="32" alt="">0xblog</a>
      <nav class="top-nav" aria-label="Main navigation">
        <a href="/"${current === 'index' ? ' aria-current="page"' : ''}>index</a>
        <a href="/rss.xml">rss</a>
        <button class="theme-button" type="button" aria-label="Switch to dark theme" title="Switch theme" data-theme-toggle>◐</button>
      </nav>
    </div>
    <hr class="rule">
  </header>
  <main class="wrap">${content}</main>
  <footer class="footer wrap"><span>0xblog</span><div class="footer-links"><a href="/rss.xml">rss</a><a href="https://sybr1d.xyz/">sy.br1d ↗</a></div></footer>
  <script src="/site.js" defer></script>
</body>
</html>`
}

function indexPage(posts) {
  const items = posts.map(post => `<li class="entry"><time datetime="${post.date}">${post.date}</time><div><h2><a href="/posts/${post.slug}/">${escape(post.title)}</a></h2><p>${escape(post.summary)}</p></div></li>`).join('\n')
  return shell('0xblog', 'Notes by sy.br1d.', `<section class="intro"><p class="eyebrow">sy.br1d / notes</p><h1>Things worth writing down.</h1><p>Research, experiments and whatever else I want to keep here.</p></section><section aria-labelledby="notes-heading"><div class="section-label"><span id="notes-heading">notes</span><span>${String(posts.length).padStart(2, '0')}</span></div>${posts.length ? `<ul class="entries">${items}</ul>` : '<div class="empty">Nothing here yet.</div>'}</section>`, 'index')
}

function postPage(post) {
  const renderer = new marked.Renderer()
  renderer.html = () => ''
  renderer.link = ({ href, title, tokens }) => {
    const safeHref = /^(https?:\/\/|\/|#)/i.test(href || '') ? href : '#'
    const external = /^https?:\/\//i.test(safeHref)
    return `<a href="${escape(safeHref)}"${title ? ` title="${escape(title)}"` : ''}${external ? ' rel="noopener noreferrer"' : ''}>${renderer.parser.parseInline(tokens)}</a>`
  }
  const body = marked.parse(post.body, { renderer, gfm: true })
  return shell(`${post.title} — 0xblog`, post.summary, `<article class="post"><a class="back" href="/">← index</a><header class="post-header"><time datetime="${post.date}">${post.date}</time><h1>${escape(post.title)}</h1><p class="post-summary">${escape(post.summary)}</p></header><div class="prose">${body}</div></article>`, 'post')
}

async function writePage(file, html) {
  await mkdir(join(output, file), { recursive: true })
  await writeFile(join(output, file, 'index.html'), html, 'utf8')
}

async function build() {
  const posts = await loadPosts()
  await rm(output, { recursive: true, force: true })
  await mkdir(output, { recursive: true })
  await cp(join(root, 'public'), output, { recursive: true })
  await writeFile(join(output, 'index.html'), indexPage(posts))
  for (const post of posts) await writePage(join('posts', post.slug), postPage(post))
  const rssItems = posts.map(post => `<item><title>${escape(post.title)}</title><link>${escape(siteUrl)}/posts/${post.slug}/</link><guid>${escape(siteUrl)}/posts/${post.slug}/</guid><description>${escape(post.summary)}</description><pubDate>${new Date(`${post.date}T12:00:00Z`).toUTCString()}</pubDate></item>`).join('')
  await writeFile(join(output, 'rss.xml'), `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>0xblog</title><link>${escape(siteUrl)}/</link><description>Notes by sy.br1d.</description>${rssItems}</channel></rss>`)
  console.log(`Built ${posts.length} post${posts.length === 1 ? '' : 's'}${preview ? ' with local sample' : ''}.`)
}

await build()
