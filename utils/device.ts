// utils/device.ts
import { driver } from '@wdio/globals'
import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { getAndroidAppUnderTest, getAndroidAppPath, shouldAllowNotifications } from './config'

/* ------------------------- Platform helpers ------------------------- */
export const isAndroid = () => (driver as any).isAndroid === true
export const isIOS = () => (driver as any).isIOS === true

/* ------------------------- ADB resolve ------------------------- */
function resolveAdb(): string {
  const adbFromHome = path.join(
    process.env.ANDROID_HOME || '',
    'platform-tools',
    process.platform === 'win32' ? 'adb.exe' : 'adb'
  )
  return fs.existsSync(adbFromHome) ? adbFromHome : 'adb'
}

/* ------------------------- User detection (Work profile safe) ------------------------- */
function parseFirstNumber(s: string): number | null {
  const m = s.match(/(-?\d+)/)
  return m ? Number(m[1]) : null
}

/** Pre-session: get current user id via ADB (works even before WD session) */
function getCurrentUserIdPreSession(udid?: string): number {
  const adb = resolveAdb()
  const dev = udid ? `-s ${udid}` : ''
  try {
    const out = execSync(`"${adb}" ${dev} shell cmd activity get-current-user`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString()
    const id = parseFirstNumber(out)
    if (id !== null) return id
  } catch {}
  try {
    const out = execSync(`"${adb}" ${dev} shell am get-current-user`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString()
    const id = parseFirstNumber(out)
    if (id !== null) return id
  } catch {}
  return 0
}

/** In-session: get current user id via mobile:shell */
async function getCurrentUserIdInSession(): Promise<number> {
  try {
    const out = String(await driver.execute('mobile: shell', {
      command: 'cmd', args: ['activity', 'get-current-user'], includeStderr: true,
    }))
    const id = parseFirstNumber(out)
    if (id !== null) return id
  } catch {}
  try {
    const out = String(await driver.execute('mobile: shell', {
      command: 'am', args: ['get-current-user'], includeStderr: true,
    }))
    const id = parseFirstNumber(out)
    if (id !== null) return id
  } catch {}
  return 0
}

/* ------------------------- Safe resolvers ------------------------- */
export async function getCurrentAndroidPackage(): Promise<string | null> {
  try {
    if (isAndroid() && (driver as any).getCurrentPackage) {
      const current = await (driver as any).getCurrentPackage()
      if (current) return String(current)
    }
  } catch {}
  return null
}

export async function getCurrentAndroidActivity(): Promise<string | null> {
  try {
    if (isAndroid() && (driver as any).getCurrentActivity) {
      const act = await (driver as any).getCurrentActivity()
      if (act) return String(act)
    }
  } catch {}
  return null
}

export async function getAndroidPackageSafe(): Promise<string | null> {
  try {
    const caps: any = (driver as any).capabilities ?? {}
    const pkg = caps['appium:appPackage'] ?? caps.appPackage
    if (pkg) return String(pkg)
  } catch {}
  try {
    const current = await getCurrentAndroidPackage()
    if (current) return current
  } catch {}
  try {
    const info = getAndroidAppUnderTest?.()
    if ((info as any)?.package) return String((info as any).package)
  } catch {}
  return null
}

/**
 * IMPORTANT: if APP_ACTIVITY_STRICT=false, do NOT fall back to config.
 * That avoids trying to start a wrong activity later.
 */
export async function getAndroidActivitySafe(): Promise<string | null> {
  const strict = String(process.env.APP_ACTIVITY_STRICT ?? 'true').toLowerCase() !== 'false'
  try {
    const caps: any = (driver as any).capabilities ?? {}
    const act = caps['appium:appActivity'] ?? caps.appActivity
    if (act) return String(act)
  } catch {}
  if (!strict) return null
  try {
    const info = getAndroidAppUnderTest?.()
    if ((info as any)?.activity) return String((info as any).activity)
  } catch {}
  return null
}

/* Resolve the launchable activity via ADB for logging / fallback */
async function resolveLaunchableActivityViaAdb(pkg: string): Promise<string | null> {
  try {
    const out = await driver.execute('mobile: shell', {
      command: 'cmd',
      args: ['package', 'resolve-activity', '--brief', '-c', 'android.intent.category.LAUNCHER', pkg],
      includeStderr: true,
    })
    const s = String(out).trim()
    // Format can be like: "com.aurora.pa.my/.SomeLauncherActivity"
    const line = s.split(/\r?\n/).pop() || ''
    if (line.includes('/')) {
      return line.split('/')[1] // returns ".SomeLauncherActivity" or full name
    }
  } catch {}
  return null
}

/* ------------------------- PRE-SESSION (no WebDriver needed) ------------------------- */
/** Install the APK if missing, and pre-grant notifications for the correct user */
export function ensureAppInstalledPreSession(udid?: string) {
  let info: { package: string; activity?: string } | null = null
  try { info = getAndroidAppUnderTest() as any } catch {}

  const apk = getAndroidAppPath()
  console.log(`[setup] ensureAppInstalledPreSession: udid=${udid ?? '(default)'} pkg=${info?.package ?? '(missing)'} apk=${apk ?? '(missing)'}`)

  if (!info?.package || !apk) {
    console.warn('[setup] Skipping install check: missing APP_PACKAGE or APP_PATH (file not found).')
    return
  }
  if (!fs.existsSync(apk)) throw new Error(`APP_PATH not found: ${apk}`)

  const adb = resolveAdb()
  execSync(`"${adb}" version`, { stdio: ['ignore', 'pipe', 'pipe'] })
  const dev = udid ? `-s ${udid}` : ''
  const userId = getCurrentUserIdPreSession(udid)
  console.log(`[setup] Active Android user id = ${userId}`)

  // Is app installed for that user?
  let installed = false
  try {
    const out = execSync(
      `"${adb}" ${dev} shell pm path --user ${userId} ${info.package}`,
      { stdio: ['ignore', 'pipe', 'pipe'] }
    ).toString().trim()
    installed = out.startsWith('package:')
  } catch {}

  if (!installed) {
    console.log(`[setup] ${info.package} not installed (user ${userId}) → installing…`)
    execSync(`"${adb}" ${dev} install -r -d "${apk}"`, { stdio: 'inherit' })
    console.log('[setup] Install complete')
  } else {
    console.log(`[setup] ${info.package} already installed for user ${userId} → skip install`)
  }

  if (shouldAllowNotifications()) {
    try { pregrantNotificationsPreSession(info.package, udid, userId) } catch {}
  }
}

/** Grant POST_NOTIFICATIONS with ADB before the app ever launches */
export function pregrantNotificationsPreSession(pkg: string, udid?: string, userId?: number) {
  const adb = resolveAdb()
  const dev = udid ? `-s ${udid}` : ''
  const uid = userId ?? getCurrentUserIdPreSession(udid)
  try { execSync(`"${adb}" ${dev} shell pm grant --user ${uid} ${pkg} android.permission.POST_NOTIFICATIONS`, { stdio: ['ignore', 'pipe', 'pipe'] }) } catch {}
  try { execSync(`"${adb}" ${dev} shell cmd appops set --user ${uid} ${pkg} POST_NOTIFICATION allow`, { stdio: ['ignore', 'pipe', 'pipe'] }) } catch {}
  try {
    const res = execSync(`"${adb}" ${dev} shell cmd appops get --user ${uid} ${pkg} POST_NOTIFICATION`, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim()
    console.log(`[setup] POST_NOTIFICATION for ${pkg}@user${uid}: ${res || 'set/ok'}`)
  } catch {}
}

/* ------------------------- IN-SESSION safety net ------------------------- */
export async function ensureAppInstalled() {
  if (!isAndroid()) return
  const pkg = await getAndroidPackageSafe()
  const apk = getAndroidAppPath()
  if (!pkg || !apk || !fs.existsSync(apk)) return

  const uid = await getCurrentUserIdInSession()
  try {
    const out = await driver.execute('mobile: shell', {
      command: 'pm',
      args: ['path', '--user', String(uid), pkg],
      includeStderr: true,
    })
    const has = String(out).trim().startsWith('package:')
    if (!has) {
      await driver.installApp(apk)
    }
  } catch {
    try { await driver.installApp(apk) } catch {}
  }
}

/** Foreground grant via appops/pm using the current user id */
export async function grantNotificationsInSessionForCurrentUser(pkg: string) {
  const uid = await getCurrentUserIdInSession()
  try {
    await driver.execute('mobile: shell', {
      command: 'cmd',
      args: ['appops', 'set', '--user', String(uid), pkg, 'POST_NOTIFICATION', 'allow'],
      includeStderr: true,
    })
  } catch {}
  try {
    await driver.execute('mobile: shell', {
      command: 'pm',
      args: ['grant', '--user', String(uid), pkg, 'android.permission.POST_NOTIFICATIONS'],
      includeStderr: true,
    })
  } catch {}
}

/** Tap the OS notification prompt if it still appears (OEM skins) */
export async function acceptNotificationsDialogIfPresent(timeoutMs = 2500) {
  if (!isAndroid()) return false
  const deadline = Date.now() + timeoutMs
  const selectors = [
    'new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_button")',
    'new UiSelector().resourceId("com.android.permissioncontroller:id/permission_allow_foreground_only_button")',
    'new UiSelector().textMatches("(?i)allow")',
    'new UiSelector().text("Allow")',
    'new UiSelector().resourceId("android:id/button1")',
  ]
  while (Date.now() < deadline) {
    for (const s of selectors) {
      try {
        const el = await $(`android=${s}`)
        if (await el.isDisplayed()) { await el.click(); return true }
      } catch {}
    }
    await driver.pause(200)
  }
  return false
}

/* ------------------------- Navigation / Device ops ------------------------- */
export async function goBack() {
  if (isAndroid()) {
    await driver.back()
  } else {
    try { await driver.execute('mobile: pressButton', { name: 'home' }) } catch {}
  }
}

type Orientation = 'LANDSCAPE' | 'PORTRAIT'
export async function setOrientation(orientation: Orientation) {
  try {
    const value = (orientation ?? 'PORTRAIT').toUpperCase() as Orientation
    await driver.setOrientation(value)
  } catch {}
}

export async function openDeepLink(url: string) {
  if (isAndroid()) {
    const targetPkg = (await getAndroidPackageSafe()) || 'com.android.chrome'
    await driver.execute('mobile: deepLink', { url, package: targetPkg })
  } else {
    await driver.execute('mobile: deepLink', { url, bundleId: 'com.apple.mobilesafari' })
  }
}

/* ------------------------- App lifecycle helpers (Android) ------------------------- */
export async function restartFreshApp(): Promise<void> {
  if (!isAndroid()) return
  await ensureAppInstalled() // safety: if wiped mid-run

  const pkg = await getAndroidPackageSafe()
  if (!pkg) return

  const strict = String(process.env.APP_ACTIVITY_STRICT ?? 'true').toLowerCase() !== 'false'
  const configuredActivity = strict ? (await getAndroidActivitySafe()) : null
  const uid = await getCurrentUserIdInSession()

  try { await driver.terminateApp(pkg) } catch {}
  try {
    await driver.execute('mobile: shell', {
      command: 'pm',
      args: ['clear', '--user', String(uid), pkg],
      includeStderr: true,
    })
  } catch {}

  // Re-grant notifications after clear if desired
  if (shouldAllowNotifications()) {
    try { await grantNotificationsInSessionForCurrentUser(pkg) } catch {}
  }

  // Preferred launch path: let the OS/launcher bring the app up
  let launched = false
  try {
    await driver.activateApp(pkg) // uses launcher/main activity
    launched = true
  } catch {
    launched = false
  }

  // If activateApp failed and we are strict, try the configured activity
  if (!launched && configuredActivity) {
    try {
      await (driver as any).startActivity(pkg, configuredActivity)
      launched = true
    } catch {
      launched = false
    }
  }

  // As a last resort, resolve the launchable activity and try that, or use monkey
  if (!launched) {
    const resolved = await resolveLaunchableActivityViaAdb(pkg)
    if (resolved) {
      try {
        await (driver as any).startActivity(pkg, resolved)
        launched = true
      } catch {}
    }
  }
  if (!launched) {
    try {
      await driver.execute('mobile: shell', {
        command: 'monkey',
        args: ['-p', pkg, '-c', 'android.intent.category.LAUNCHER', '1'],
        includeStderr: true,
      })
      launched = true
    } catch {}
  }

  // Stabilize: ensure app is foreground
  try {
    await driver.waitUntil(
      async () => (await getCurrentAndroidPackage()) === pkg,
      { timeout: 8000, timeoutMsg: `App ${pkg} not foreground after restart` }
    )
  } catch {}
}

export async function terminateAppSafe(pkg?: string | null) {
  if (!isAndroid()) return
  const target = pkg ?? (await getAndroidPackageSafe())
  if (!target) return
  try { await driver.terminateApp(target) } catch {}
}

export async function activateAppSafe(pkg?: string | null, activity?: string | null) {
  if (!isAndroid()) return
  const target = pkg ?? (await getAndroidPackageSafe())
  if (!target) return
  const strict = String(process.env.APP_ACTIVITY_STRICT ?? 'true').toLowerCase() !== 'false'
  const act = strict ? (activity ?? (await getAndroidActivitySafe())) : null
  try {
    if (act) {
      await (driver as any).startActivity(target, act)
    } else {
      await driver.activateApp(target)
    }
  } catch {}
}

/* ------------------------- Reporting helper ------------------------- */
export function getDeviceTag(): string {
  try {
    const caps: any = (driver as any).capabilities ?? {}
    const udid =
      caps['appium:udid'] ||
      caps['udid'] ||
      caps['appium:deviceName'] ||
      caps.deviceName ||
      'device'
    const platform =
      caps['platformName'] || caps['appium:platformName'] || (isAndroid() ? 'Android' : 'iOS')
    const version = caps['appium:platformVersion'] || caps.platformVersion || ''
    return [udid, platform, version].filter(Boolean).join('_')
  } catch {
    return 'device'
  }
}
