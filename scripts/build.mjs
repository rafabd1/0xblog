import { readFile, readdir, mkdir, rm, cp, writeFile } from 'node:fs/promises'
import { resolve, join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { marked } from 'marked'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const preview = process.argv.includes('--preview')
const output = join(root, preview ? '.preview' : 'dist')
const siteUrl = (preview ? `http://127.0.0.1:${process.env.PORT || 4335}` : process.env.SITE_URL || 'https://example.invalid').replace(/\/$/, '')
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
  let directory = join(root, 'posts')
  const list = async dir => (await readdir(dir)).filter(name => name.endsWith('.md'))
  let files = await list(directory)
  if (preview && !files.length) {
    directory = join(root, 'examples')
    files = await list(directory)
  }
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
  <header>
    <img src="/moth.svg" alt="" width="100" height="52">
    <nav aria-label="Main">
      <a href="/"${current === 'index' ? ' aria-current="page"' : ''}>0xblog/</a>
      <a href="https://sybr1d.xyz/">sy.br1d</a>
      <a href="/rss.xml">rss.xml</a>
      <button type="button" data-theme-toggle hidden></button>
    </nav>
  </header>
  <main>${content}</main>
  <script src="/site.js" defer></script>
</body>
</html>`
}

function dateLine(date) {
  const label = new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })
  return `<time datetime="${date}">${label}</time>`
}

function indexPage(posts) {
  const items = posts.map(post => {
    const url = `/posts/${post.slug}/`
    return `<article>
      <h2><a href="${url}">${escape(post.title)}</a></h2>
      ${dateLine(post.date)}
      <p>${escape(post.summary)} <a class="more" href="${url}" aria-label="Read more about ${escape(post.title)}">read more →</a></p>
    </article>`
  })
  return shell('0xblog', 'Notes by sy.br1d.', items.join('\n') || '<p>No posts yet.</p>', 'index')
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
  return shell(`${post.title} — 0xblog`, post.summary, `<article>
    <h1>${escape(post.title)}</h1>
    ${dateLine(post.date)}
    <div class="prose">${body}</div>
    <a href="/">← index</a>
  </article>`, 'post')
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
  console.log(`Built ${posts.length} post${posts.length === 1 ? '' : 's'} in ${basename(output)}.`)
}

await build()
