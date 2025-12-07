// utils/config.ts
import * as dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'

dotenv.config()

/** Known environment names */
export type EnvName = 'dev' | 'staging' | 'prod'

/** Reset strategies for app data */
export type ResetStrategy = 'off' | 'per_run' | 'per_test'

/** Resolve TEST_ENV (default: dev) */
export function getEnv(): EnvName {
  const env = (process.env.TEST_ENV || 'dev').toLowerCase()
  if (env === 'staging' || env === 'prod') return env
  return 'dev'
}

export function getRegion(): string | undefined {
  const r = (process.env.REGION || '').trim()
  return r || undefined
}

export function getSuite(): string | undefined {
  const s = (process.env.TEST_SUITE || '').trim()
  return s || undefined
}

/** Reads JSON relative to project root */
export function readJson<T = unknown>(relPath: string): T {
  const full = path.resolve(process.cwd(), relPath)
  const raw = fs.readFileSync(full, 'utf-8')
  return JSON.parse(raw) as T
}

/**
 * Config resolution order:
 * 1) data/config.{env}.{region}.{suite}.json
 * 2) data/config.{env}.{region}.json
 * 3) data/config.{env}.json
 */
export function getConfig<T = unknown>(): T {
  const env = getEnv()
  const region = getRegion()
  const suite = getSuite()

  const candidates: string[] = []
  if (env && region && suite) candidates.push(`data/config.${env}.${region}.${suite}.json`)
  if (env && region) candidates.push(`data/config.${env}.${region}.json`)
  if (env) candidates.push(`data/config.${env}.json`)

  for (const rel of candidates) {
    const full = path.resolve(process.cwd(), rel)
    if (fs.existsSync(full)) {
      return readJson<T>(rel)
    }
  }
  throw new Error(`Config not found. Tried: ${candidates.join(', ')}`)
}

/** Get Android device list from .env */
export function getAndroidDevices(): string[] {
  const devices = (process.env.DEVICES || '').trim()
  if (devices) {
    return devices.split(',').map(d => d.trim()).filter(Boolean)
  }
  const udid = (process.env.UDID || '').trim()
  return udid ? [udid] : []
}

/**
 * App under test (package/activity) resolution
 * - Priority: .env > config.json
 * - No hardcoded defaults
 */
export function getAndroidAppUnderTest() {
  const cfg: any = (() => {
    try {
      return getConfig<any>()
    } catch {
      return {}
    }
  })()

  const pkg = process.env.APP_PACKAGE || cfg.appPackage
  const act = process.env.APP_ACTIVITY || cfg.appActivity

  if (!pkg || !act) {
    throw new Error('APP_PACKAGE and APP_ACTIVITY must be set in .env or config JSON')
  }

  return { package: pkg, activity: act }
}

/** Resolve APK path (if APP_PATH is set) */
export function getAndroidAppPath(): string | undefined {
  const raw = (process.env.APP_PATH || '').trim()
  if (!raw) return undefined
  const abs = path.resolve(process.cwd(), raw)
  return fs.existsSync(abs) ? abs : undefined
}

/** BrowserStack credentials */
export const getBrowserStackCreds = () => ({
  user: process.env.BS_USER ?? '',
  key: process.env.BS_KEY ?? '',
  app: process.env.BS_APP_URL ?? '',
})

/**
 * CLEAR_APP strategy
 *   - off       → never clear
 *   - per_run   → clear once before suite
 *   - per_test  → clear before each test (default)
 */
export function getResetStrategy(): ResetStrategy {
  const raw = (process.env.CLEAR_APP || 'per_test').toLowerCase().trim()
  if (raw === 'off' || raw === 'per_run' || raw === 'per_test') return raw
  return 'per_test'
}

/** Toggle for allowing notifications (Android 13+) */
export function shouldAllowNotifications(): boolean {
  return String(process.env.ALLOW_NOTIFICATIONS || 'false').toLowerCase() === 'true'
}

/** NEW: control Appium's autoLaunch from .env (default: false) */
export function shouldAutoLaunch(): boolean {
  const raw = String(process.env.AUTO_LAUNCH ?? 'false').trim().toLowerCase()
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on'
}
