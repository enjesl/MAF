// utils/data.ts
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const ENV    = (process.env.TEST_ENV ?? 'dev').toLowerCase()
const REGION = (process.env.REGION   ?? 'MYS').toUpperCase()
const SUITE  = (process.env.TEST_SUITE ?? 'patient-auth').toLowerCase()

export function getSpecId(file: string): string {
  const base = path.basename(file)
  const noSpec = base.replace(/\.spec\.(t|j)sx?$/i, '')
  return noSpec.replace(/\.flow$/i, '').toLowerCase()
}

type TableArgs = { name: string; specId?: string }

export function getTableFor<T = unknown>({ name, specId }: TableArgs): T {
  const candidates = [
    path.join(ROOT, 'data', REGION, ENV, 'dt', specId ?? '', `${name}.json`),
    path.join(ROOT, 'data', REGION, ENV, 'dt', SUITE, `${name}.json`),
    path.join(ROOT, 'data', REGION, ENV, 'dt', 'common', `${name}.json`),
  ]

  let lastErr: unknown
  for (const p of candidates) {
    try {
      const txt = fs.readFileSync(p, 'utf-8')
      const parsed = JSON.parse(txt)
      // Prefer non-empty arrays; otherwise try next candidate.
      if (Array.isArray(parsed) && parsed.length === 0) {
        console.warn(`[data] ${p} loaded but empty array; trying next candidate`)
        continue
      }
      console.log(`[data] using: ${p}`)
      return parsed as T
    } catch (e) {
      lastErr = e
    }
  }
  throw new Error(`[data] '${name}' not found or all candidates empty. Tried:\n - ${candidates.join('\n - ')}` + (lastErr ? `\n(last error: ${(lastErr as Error).message})` : ''))
}
