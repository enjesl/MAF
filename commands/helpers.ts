// commands/helpers.ts
import { browser, $ } from '@wdio/globals'

/** Lightweight logger (captured by Allure console logs) */
const ts = () => new Date().toISOString()
const log = {
  info: (msg: string) => console.log(`[INFO] ${ts()} ${msg}`),
  warn: (msg: string) => console.warn(`[WARN] ${ts()} ${msg}`),
  error: (msg: string) => console.error(`[ERROR] ${ts()} ${msg}`),
}

/** AssertionError that Allure will classify as "failed" (not "broken") */
export class WDIOAssertionError extends Error {
  name = 'AssertionError'
  // keep original cause (Node 16+ supports the "cause" option, but we also append text for safety)
  constructor(message: string, cause?: unknown) {
    super(message)
    if (cause && (cause as any)?.stack) {
      this.stack = `${this.name}: ${this.message}\nCaused by: ${(cause as any).stack}`
    }
  }
}

/** Metadata you can override per call from ui.ts */
export type CommandMeta = {
  command: string
  locator?: string
  input?: string
  output?: string
  timeoutMs?: number
  retries?: number
  takeScreenshotOnError?: boolean
  takeScreenshotAfter?: boolean
  /** When true, rethrow failures as AssertionError so Allure marks "failed" instead of "broken" */
  asAssertion?: boolean
}

export type StepContext = {
  setInput: (input: string) => void
  setOutput: (output: string) => void
  attach: (name: string, content: string | Buffer, type?: string) => void
}

type StepAction<T> = (ctx: StepContext) => Promise<T>

/**
 * Element-like type:
 *  - WebdriverIO.Element (resolved)
 *  - ReturnType<typeof $> (what `$()` returns)
 */
export type ElementLike =
  | WebdriverIO.Element
  | ReturnType<typeof $>

const DEFAULTS = {
  timeoutMs: 15_000,
  retries: 1,
  takeScreenshotOnError: true,
  takeScreenshotAfter: false,
  asAssertion: false,
}

/** Allure-safe helpers (no-throw if reporter not present) */
const allureSafe = {
  startStep(name: string) {
    try {
      const Allure = require('@wdio/allure-reporter').default
      Allure.startStep(name)
    } catch { /* noop */ }
  },
  endStep(status: 'passed' | 'failed' = 'passed') {
    try {
      const Allure = require('@wdio/allure-reporter').default
      Allure.endStep(status)
    } catch { /* noop */ }
  },
  addAttachment(name: string, content: string | Buffer, type = 'text/plain') {
    try {
      const Allure = require('@wdio/allure-reporter').default
      Allure.addAttachment(name, content, type)
    } catch { /* noop */ }
  },
}

/** Resolve selector or `$()` result to a concrete Element (fixes TS2684) */
export async function resolveElement(
  target: string | ElementLike
): Promise<WebdriverIO.Element> {
  if (typeof target === 'string') return $(target) as any
  return (await target) as WebdriverIO.Element
}

/** Save PNG to filesystem and also return a base64 buffer for Allure */
export async function takeScreenshotToArtifacts(name: string) {
  const clean = name.replace(/[^\w.-]+/g, '_')
  const filePath = `./artifacts/screens/${clean}_${Date.now()}.png`
  await browser.saveScreenshot(filePath)
  const base64 = await browser.takeScreenshot()
  return { filePath, buffer: Buffer.from(base64, 'base64') }
}

/** Generic with-retries wrapper for transient UI issues */
async function withRetries<T>(retries: number, action: () => Promise<T>): Promise<T> {
  let lastErr: unknown
  for (let i = 0; i <= retries; i++) {
    try {
      return await action()
    } catch (err) {
      lastErr = err
      if (i < retries) await browser.pause(500 + i * 250)
    }
  }
  throw lastErr
}

/** The step envelope used by all commands */
export async function commandStep<T>(
  meta: CommandMeta,
  action: StepAction<T>
): Promise<T> {
  const {
    command,
    locator,
    timeoutMs = DEFAULTS.timeoutMs,
    retries = DEFAULTS.retries,
    takeScreenshotOnError = DEFAULTS.takeScreenshotOnError,
    takeScreenshotAfter = DEFAULTS.takeScreenshotAfter,
    asAssertion = DEFAULTS.asAssertion,
  } = meta

  let input: string | undefined
  let output: string | undefined

  const ctx: StepContext = {
    setInput: (i: string) => { input = i },
    setOutput: (o: string) => { output = o },
    attach: (name, content, type) => allureSafe.addAttachment(name, content, type),
  }

  const title = `${command}${locator ? ` | ${locator}` : ''}`

  return withRetries(retries, async () => {
    allureSafe.startStep(title)
    log.info(`[${command}] start ${locator ?? ''} (timeout=${timeoutMs}ms, retries=${retries})`)
    try {
      const result = await action(ctx)

      if (takeScreenshotAfter) {
        const { filePath, buffer } = await takeScreenshotToArtifacts(`${command}_after`)
        log.info(`[${command}] screenshot-after: ${filePath}`)
        ctx.attach('screenshot-after', buffer, 'image/png')
      }

      log.info(`[${command}] ok input=${input ?? ''} output=${output ?? ''}`)
      allureSafe.endStep('passed')
      return result
    } catch (err: any) {
      const msg = err?.message ?? String(err)
      log.error(`[${command}] FAILED at ${locator ?? ''} :: ${msg}`)

      if (takeScreenshotOnError) {
        try {
          const { filePath, buffer } = await takeScreenshotToArtifacts(`${command}_error`)
          log.error(`[${command}] screenshot-on-error: ${filePath}`)
          ctx.attach('screenshot-on-error', buffer, 'image/png')
        } catch (ssErr) {
          log.warn(`[${command}] failed to capture screenshot: ${String(ssErr)}`)
        }
      }

      allureSafe.endStep('failed')

      // ⬇⬇ key change: make it a test assertion failure if requested
      if (asAssertion) {
        throw new WDIOAssertionError(
          locator ? `Assertion failed for "${locator}": ${msg}` : msg,
          err
        )
      }

      throw err
    }
  })
}

/** Wait helpers (accept selector or element) */
export async function waitForDisplayed(
  locatorOrEl: string | ElementLike,
  timeoutMs = DEFAULTS.timeoutMs
) {
  const el = await resolveElement(locatorOrEl)
  await el.waitForDisplayed({ timeout: timeoutMs })
  return el
}

export async function waitForExist(
  locatorOrEl: string | ElementLike,
  timeoutMs = DEFAULTS.timeoutMs
) {
  const el = await resolveElement(locatorOrEl)
  await el.waitForExist({ timeout: timeoutMs })
  return el
}

/** Platform helpers */
export const isAndroid = () => (driver as any).isAndroid === true
export const isIOS = () => (driver as any).isIOS === true

/** Android keycode map (extend as needed) */
const ANDROID_KEYCODE: Record<string, number> = {
  enter: 66, back: 4, home: 3, search: 84, menu: 82,
  del: 67, tab: 61, space: 62,
  'arrow-up': 19, 'arrow-down': 20, 'arrow-left': 21, 'arrow-right': 22,
}

export function getAndroidKeyCode(key: string): number {
  const code = ANDROID_KEYCODE[key.toLowerCase()]
  if (code == null) throw new Error(`Unsupported Android key "${key}"`)
  return code
}
