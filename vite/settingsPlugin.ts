/// <reference types="node" />
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { formatSettings } from '../src/debug/formatSettings.ts'

/**
 * Debug-panel settings stored as files in the repo.
 *
 * - `src/settings/panel.json`: the app's settings (every panel value).
 * - `src/settings/presets/<name>.json`: named presets.
 *
 * The app imports them through `virtual:panel-settings` (bundled into the build). In dev,
 * `POST /__settings/save` writes them, so the panel's Save lands in git. Our own writes don't
 * reload the page; editing a file by hand does.
 */

const VIRTUAL = 'virtual:panel-settings'
const RESOLVED = '\0' + VIRTUAL
const API = '/__settings'
const MAX_BODY = 512 * 1024

type Values = Record<string, unknown>

/** "Cosy night!" → "cosy-night". Empty when nothing usable is left. */
export function presetSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
}

const isPlain = (v: unknown): v is Values => typeof v === 'object' && v !== null && !Array.isArray(v)
const isScalar = (v: unknown) => v === null || ['string', 'number', 'boolean'].includes(typeof v)
/** Panel values are scalars or small objects/arrays of scalars (vectors, colours). */
const isValue = (v: unknown) =>
  isScalar(v) || ((Array.isArray(v) || isPlain(v)) && Object.values(v as object).every(isScalar))

function readJson(file: string): Values | null {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return isPlain(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function settingsPlugin(): Plugin {
  let dir = ''
  let presetsDir = ''
  let canWrite = false
  /** Files we just wrote (path → content), so their change events don't reload the page. */
  const ownWrites = new Map<string, string>()

  const rel = (file: string) => path.relative(path.dirname(path.dirname(dir)), file).split(path.sep).join('/')

  function readAll() {
    const panel = readJson(path.join(dir, 'panel.json')) ?? {}
    const presets: Record<string, Values> = {}
    if (fs.existsSync(presetsDir)) {
      for (const f of fs.readdirSync(presetsDir).sort()) {
        if (!f.endsWith('.json')) continue
        const values = readJson(path.join(presetsDir, f))
        if (values) presets[f.slice(0, -5)] = values
      }
    }
    return { panel, presets }
  }

  function write(file: string, values: Values) {
    const text = formatSettings(values)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    ownWrites.set(path.normalize(file), text)
    const tmp = path.join(path.dirname(file), `.${path.basename(file)}.tmp`)
    fs.writeFileSync(tmp, text)
    fs.renameSync(tmp, file)
  }

  return {
    name: 'panel-settings',
    configResolved(config) {
      dir = path.join(config.root, 'src', 'settings')
      presetsDir = path.join(dir, 'presets')
      canWrite = config.command === 'serve'
    },
    resolveId(id) {
      if (id === VIRTUAL) return RESOLVED
    },
    load(id) {
      if (id !== RESOLVED) return
      const { panel, presets } = readAll()
      return [
        `export const panel = ${JSON.stringify(panel)};`,
        `export const presets = ${JSON.stringify(presets)};`,
        `export const canWrite = ${canWrite};`,
      ].join('\n')
    },
    configureServer(server) {
      const onFile = (file: string) => {
        const f = path.normalize(file)
        if (!f.endsWith('.json') || !(path.dirname(f) === dir || path.dirname(f) === presetsDir)) return
        // Next page load gets the new content.
        const graph = server.environments.client.moduleGraph
        const mod = graph.getModuleById(RESOLVED)
        if (mod) graph.invalidateModule(mod)
        // Our own save: the panel already shows these values, no reload.
        const own = ownWrites.get(f)
        if (own !== undefined) {
          let text: string | null = null
          try {
            text = fs.readFileSync(f, 'utf8')
          } catch {
            /* deleted */
          }
          if (text === own) return
          ownWrites.delete(f)
        }
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.add(dir)
      server.watcher.on('change', onFile)
      server.watcher.on('add', onFile)
      server.watcher.on('unlink', onFile)

      server.middlewares.use(API, (req, res) => {
        const reply = (status: number, body: Values) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(body))
        }
        if (req.method !== 'POST' || req.url?.split('?')[0] !== '/save') return reply(404, { error: 'Not found' })
        // JSON only: a cross-site form can't send this without a CORS preflight.
        if (!req.headers['content-type']?.startsWith('application/json'))
          return reply(415, { error: 'Expected JSON' })

        let size = 0
        const chunks: Buffer[] = []
        req.on('data', (c: Buffer) => {
          size += c.length
          if (size > MAX_BODY) req.destroy()
          else chunks.push(c)
        })
        req.on('end', () => {
          let body: { values?: unknown; name?: unknown; overwrite?: unknown }
          try {
            body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          } catch {
            return reply(400, { error: 'Invalid JSON' })
          }
          const { values } = body
          if (!isPlain(values) || !Object.values(values).every(isValue))
            return reply(400, { error: 'Values must be an object of panel values' })

          let file = path.join(dir, 'panel.json')
          let name: string | undefined
          if (body.name !== undefined) {
            name = typeof body.name === 'string' ? presetSlug(body.name) : ''
            if (!name) return reply(400, { error: 'Use letters, numbers or dashes in the name' })
            file = path.join(presetsDir, `${name}.json`)
            if (fs.existsSync(file) && body.overwrite !== true)
              // 200, not 409: the client asks before replacing (and the console stays clean).
              return reply(200, { exists: true, name })
          }
          try {
            write(file, values)
          } catch (e) {
            return reply(500, { error: `Could not write ${rel(file)}: ${(e as Error).message}` })
          }
          reply(200, { ok: true, file: rel(file), name })
        })
      })
    },
  }
}
