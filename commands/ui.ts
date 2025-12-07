// commands/ui.ts
import { browser, $ } from '@wdio/globals'
import {
  commandStep,
  waitForDisplayed,
  waitForExist,
  resolveElement,
  isAndroid,
  isIOS,
  getAndroidKeyCode,
  type CommandMeta,
  type ElementLike,
} from './helpers'

/** Common meta you can override per call */
const meta = (command: string, locator?: string, overrides?: Partial<CommandMeta>): CommandMeta => ({
  command,
  locator,
  timeoutMs: 15_000,
  retries: 1,
  takeScreenshotOnError: true,
  takeScreenshotAfter: false,
  ...overrides,
})

/* =========================
 * BASIC INTERACTIONS
 * ========================= */

export async function cmdTap(target: string | ElementLike, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('cmdTap', locator, m), async () => {
    const el = await waitForDisplayed(target, m?.timeoutMs)
    await el.click()
  })
}

export async function cmdFill(
  target: string | ElementLike,
  value: string,
  m?: Partial<CommandMeta>
) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('cmdFill', locator, m), async ({ setInput }) => {
    const el = await waitForDisplayed(target, m?.timeoutMs)
    // Focus/tap into the field first
    await el.click()
    // Replace any old value with the new one
    await el.clearValue()
    await el.setValue(value)
    setInput(value)
  })
}

export async function cmdAppend(target: string | ElementLike, value: string, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('cmdAppend', locator, m), async ({ setInput }) => {
    const el = await waitForDisplayed(target, m?.timeoutMs)
    await el.addValue(value)
    setInput(value)
  })
}

export async function cmdGetText(target: string | ElementLike, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('cmdGetText', locator, m), async ({ setOutput }) => {
    const el = await waitForDisplayed(target, m?.timeoutMs)
    const txt = await el.getText()
    setOutput(txt)
    return txt
  })
}

export async function cmdClear(target: string | ElementLike, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('cmdClear', locator, m), async () => {
    const el = await waitForDisplayed(target, m?.timeoutMs)
    await el.clearValue()
  })
}

export async function cmdHideKeyboard(m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdHideKeyboard', undefined, m), async () => {
    if (isAndroid()) {
      try { await driver.hideKeyboard?.() } catch { /* already hidden */ }
    } else if (isIOS()) {
      try { await browser.keys(['Return']) } catch { /* noop */ }
    }
  })
}

export async function cmdBack(m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdBack', undefined, m), async () => {
    if (isAndroid()) {
      await driver.back()
    } else if (isIOS()) {
      // Prefer a UI back button in iOS flows; fallback shown here for sims
      try { await browser.execute('mobile: pressButton', { name: 'home' }) } catch { /* noop */ }
    }
  })
}

export async function cmdKeyboardPress(key: string, m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdKeyboardPress', undefined, m), async ({ setInput }) => {
    if (isAndroid()) {
      const code = getAndroidKeyCode(key)
      await (driver as any).pressKeyCode(code)
    } else {
      await browser.keys([key])
    }
    setInput(key)
  })
}

/* =========================
 * WAITS / VISIBILITY
 * ========================= */

export async function cmdWaitVisible(target: string | ElementLike, timeoutMs = 15_000, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('cmdWaitVisible', locator, { ...m, timeoutMs }), async () => {
    await waitForDisplayed(target, timeoutMs)
  })
}

export async function cmdWaitGone(target: string | ElementLike, timeoutMs = 15_000, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('cmdWaitGone', locator, { ...m, timeoutMs }), async () => {
    const el = await resolveElement(target)
    await el.waitForDisplayed({ timeout: timeoutMs, reverse: true })
  })
}

export async function cmdWaitExist(target: string | ElementLike, timeoutMs = 15_000, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('cmdWaitExist', locator, { ...m, timeoutMs }), async () => {
    await waitForExist(target, timeoutMs)
  })
}

/* =========================
 * ASSERTIONS (expect-webdriverio)
 * ========================= */

export async function assertVisible(target: string | ElementLike, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('assertVisible', locator, m), async () => {
    const el = await waitForExist(target, m?.timeoutMs)
    await expect(el).toBeDisplayed()
  })
}

export async function assertNotVisible(target: string | ElementLike, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('assertNotVisible', locator, m), async () => {
    const el = await resolveElement(target)
    if (await el.isExisting()) {
      await expect(el).not.toBeDisplayed()
    } else {
      await expect(el).not.toExist()
    }
  })
}

export async function assertTextEquals(target: string | ElementLike, expected: string, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('assertTextEquals', locator, m), async ({ setInput }) => {
    const el = await waitForDisplayed(target, m?.timeoutMs)
    setInput(expected)
    await expect(el).toHaveText(expected)
  })
}


export async function assertValueEquals(target: string | ElementLike, expected: string, m?: Partial<CommandMeta>) {
  const locator = typeof target === 'string' ? target : '<ElementRef>'
  return commandStep(meta('assertValueEquals', locator, m), async ({ setInput }) => {
    const el = await waitForDisplayed(target, m?.timeoutMs)
    setInput(expected)
    await expect(el).toHaveValue(expected)
  })
}

/* =========================
 * GESTURES
 * ========================= */

export async function cmdSwipe(
  args: { startX: number; startY: number; endX: number; endY: number; durationMs?: number },
  m?: Partial<CommandMeta>
) {
  const { startX, startY, endX, endY, durationMs = 400 } = args
  const label = `(${startX},${startY})->(${endX},${endY})`
  return commandStep(meta('cmdSwipe', label, m), async () => {
    await driver.performActions([{
      type: 'pointer',
      id: 'finger1',
      parameters: { pointerType: 'touch' },
      actions: [
        { type: 'pointerMove', duration: 0, x: startX, y: startY },
        { type: 'pointerDown', button: 0 },
        { type: 'pause', duration: 50 },
        { type: 'pointerMove', duration: durationMs, x: endX, y: endY },
        { type: 'pointerUp', button: 0 },
      ],
    }])
    await driver.releaseActions()
  })
}

export async function cmdScrollToText(text: string, m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdScrollToText', text, m), async () => {
    if (isAndroid()) {
      const selector = `android=new UiScrollable(new UiSelector().scrollable(true)).scrollTextIntoView("${text}")`
      await $(selector).waitForExist({ timeout: m?.timeoutMs ?? 15000 })
    } else if (isIOS()) {
      const predicate = `type == 'XCUIElementTypeStaticText' AND name CONTAINS '${text}'`
      const el = await $(`-ios predicate string:${predicate}`)
      await el.scrollIntoView()
    }
  })
}

/* =========================
 * APP / DEVICE
 * ========================= */

export async function cmdLaunchApp(m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdLaunchApp', undefined, m), async () => {
    await driver.launchApp()
  })
}

export async function cmdTerminateApp(bundleOrPackage: string, m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdTerminateApp', bundleOrPackage, m), async ({ setInput }) => {
    setInput(bundleOrPackage)
    await driver.terminateApp(bundleOrPackage)
  })
}

export async function cmdActivateApp(bundleOrPackage: string, m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdActivateApp', bundleOrPackage, m), async ({ setInput }) => {
    setInput(bundleOrPackage)
    await driver.activateApp(bundleOrPackage)
  })
}

export async function cmdSetLocation(lat: number, lon: number, alt = 10, m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdSetLocation', `${lat},${lon}`, m), async ({ setInput }) => {
    setInput(`${lat},${lon},${alt}`)
    await driver.setGeoLocation({ latitude: lat, longitude: lon, altitude: alt } as any)
  })
}

/* =========================
 * SELECTOR-BY-TEXT HELPERS
 * ========================= */

export async function cmdTapByText(text: string, m?: Partial<CommandMeta>) {
  const locator = isAndroid()
    ? `android=new UiSelector().text("${text}")`
    : `-ios predicate string:type == 'XCUIElementTypeAny' AND name == "${text}"`
  return cmdTap(locator, { ...m, command: 'cmdTapByText' } as any)
}

export async function cmdFillByLabel(label: string, value: string, m?: Partial<CommandMeta>) {
  const locator = isIOS()
    ? `-ios class chain:**/*[\`label == "${label}" OR name == "${label}"\`]`
    : `android=new UiSelector().description("${label}")`
  return cmdFill(locator, value, { ...m, command: 'cmdFillByLabel' } as any)
}

/* =========================
 * ANDROID TOAST / PERMISSIONS
 * ========================= */

export async function cmdWaitForToastAndroid(textContains: string, timeoutMs = 8_000, m?: Partial<CommandMeta>) {
  if (!isAndroid()) return
  return commandStep(meta('cmdWaitForToastAndroid', textContains, { ...m, timeoutMs }), async () => {
    const toast = await $(`/hierarchy/android.widget.Toast[contains(@text,"${textContains}")]`)
    await toast.waitForExist({ timeout: timeoutMs })
  })
}

export async function cmdGrantAndroidPermission(permission: string, m?: Partial<CommandMeta>) {
  return commandStep(meta('cmdGrantAndroidPermission', permission, m), async ({ setInput }) => {
    setInput(permission)
    await driver.execute('mobile: shell', {
      command: 'appops',
      args: ['set', (driver as any).caps.appPackage, permission, 'allow'],
    } as any)
  })
}
