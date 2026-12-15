import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { watch } from 'node:fs'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const dist = join(root, '.preview')
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.xml': 'application/rss+xml; charset=utf-8', '.woff2': 'font/woff2' }
let building = Promise.resolve()
function rebuild() {
  building = building.then(() => new Promise((done, fail) => {
    const child = spawn(process.execPath, [join(root, 'scripts', 'build.mjs'), '--preview'], { stdio: 'inherit' })
    child.on('exit', code => code === 0 ? done() : fail(new Error(`Build exited with ${code}`)))
  })).catch(error => console.error(error))
  return building
}
await rebuild()
for (const folder of ['posts', 'examples', 'public']) watch(join(root, folder), { recursive: true }, () => rebuild())
const port = Number(process.env.PORT || 4335)
createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, `http://127.0.0.1:${port}`).pathname)
    const file = resolve(dist, `.${pathname}`, pathname.endsWith('/') ? 'index.html' : '')
    if (!(file === dist || file.startsWith(dist + sep))) throw new Error('Outside output directory')
    const data = await readFile(file)
    response.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    response.end(data)
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Not found')
  }
}).listen(port, '127.0.0.1', () => console.log(`Local preview: http://127.0.0.1:${port}/`))
