// config/wdio.local.android.conf.ts
import path from 'path'
import { driver } from '@wdio/globals'
import { sharedConfig } from './wdio.shared.conf'
import {
  getAndroidDevices,
  getAndroidAppUnderTest,
  getAndroidAppPath,
  getResetStrategy,
  shouldAllowNotifications,
  shouldAutoLaunch,
} from '../utils/config'
import {
  restartFreshApp,
  getAndroidPackageSafe,
  terminateAppSafe,
  ensureAppInstalledPreSession,
  acceptNotificationsDialogIfPresent,
  grantNotificationsInSessionForCurrentUser,
} from '../utils/device'
import {
  ensureDirs,
  writeAllureEnvironment,
  addPerTestAllureMetadata,
} from '../utils/report'

// ── Android SDK/JDK bootstrap (so adb exists in PATH on Windows/CI) ───────────
const USERPROFILE = process.env.USERPROFILE || process.env.HOME || 'C:\\Users\\Public'
const FALLBACK_SDK = path.join(USERPROFILE, 'AppData', 'Local', 'Android', 'Sdk')
const FALLBACK_JDK = process.env.JAVA_HOME || 'C:\\Program Files\\Eclipse Adoptium\\jdk-17'

if (!process.env.ANDROID_HOME) process.env.ANDROID_HOME = FALLBACK_SDK
if (!process.env.ANDROID_SDK_ROOT) process.env.ANDROID_SDK_ROOT = process.env.ANDROID_HOME
if (!process.env.JAVA_HOME) process.env.JAVA_HOME = FALLBACK_JDK

process.env.PATH = [
  process.env.PATH || '',
  path.join(process.env.ANDROID_HOME!, 'platform-tools'),
  path.join(process.env.ANDROID_HOME!, 'emulator'),
  path.join(process.env.ANDROID_HOME!, 'cmdline-tools', 'latest', 'bin'),
].join(path.delimiter)
// ──────────────────────────────────────────────────────────────────────────────

// Discover devices / app identity
const devices = getAndroidDevices()
const appInfo = getAndroidAppUnderTest()
const appPath = getAndroidAppPath() // for Allure / installer visibility
const resetStrategy = getResetStrategy()

/**
 * Avoid double-launch with CLEAR_APP=per_test.
 * AUTO_LAUNCH comes from .env (default false).
 */
const autoLaunchEnv = shouldAutoLaunch()
const autoLaunch = resetStrategy === 'per_test' ? false : autoLaunchEnv

/** NEW: opt-out of strict activity usage with APP_ACTIVITY_STRICT=false */
const activityStrict = String(process.env.APP_ACTIVITY_STRICT ?? 'true').toLowerCase() !== 'false'

// Build caps (attach to an installed app; pre-session hook installs if missing)
const capabilities = (devices.length ? devices : [undefined]).map((udid, idx) => {
  const caps: WebdriverIO.Capabilities = {
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:deviceName': udid || `AndroidDevice${idx + 1}`,
    ...(udid ? { 'appium:udid': udid } : {}),
    'appium:appPackage': appInfo.package,
    // Only pass appActivity if we are strict; otherwise let Appium/launcher resolve
    ...(activityStrict && appInfo.activity ? { 'appium:appActivity': appInfo.activity } : {}),
    'appium:noReset': true,
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 3600,
    'appium:appWaitPackage': appInfo.package,
    'appium:appWaitActivity': '*',
    'appium:autoLaunch': autoLaunch,
  }
  return caps
})

export const config: WebdriverIO.Config = {
  ...sharedConfig,

  hostname: '127.0.0.1',
  port: 4723,
  path: '/',

  specs: [
    path.resolve(__dirname, '../tests/specs/**/*.spec.ts'),
    path.resolve(__dirname, '../tests/flows/**/*.flow.spec.ts'),
  ],

  suites: {
    all: [
      path.resolve(__dirname, '../tests/specs/**/*.spec.ts'),
      path.resolve(__dirname, '../tests/flows/**/*.flow.spec.ts'),
    ],
    flows: [path.resolve(__dirname, '../tests/flows/**/*.flow.spec.ts')],
    specs: [path.resolve(__dirname, '../tests/specs/**/*.spec.ts')],
    firstlaunch: [path.resolve(__dirname, '../tests/flows/firstlaunch.flow.spec.ts')],
  },

  maxInstances: Math.max(1, devices.length || 1),

  services: [[
    'appium',
    {
      command: 'appium',
      args: {
        address: '127.0.0.1',
        port: 4723,
        basePath: '/',
        allowInsecure: '*:adb_shell',
      },
    },
  ]],

  capabilities,

  /** Install-if-missing BEFORE session creation (works local & CI) */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  beforeSession: function (_config: any, caps: any) {
    const udid = caps['appium:udid'] || caps['udid'] || undefined
    console.log(`[setup] beforeSession: starting install+perm check (udid=${udid ?? '(default)'}).`)
    ensureAppInstalledPreSession(udid)
  },

  onPrepare: () => {
    ensureDirs('artifacts/screens', 'allure-results')
    writeAllureEnvironment({
      suiteName: 'Android Local',
      devices,
      appPackage: appInfo?.package,
      appActivity: appInfo?.activity,
      appPath,
      CLEAR_APP: resetStrategy,
      AUTO_LAUNCH: String(autoLaunch),
      APP_ACTIVITY_STRICT: String(activityStrict),
    })
  },

  // If Appium won't auto-launch, we do a single controlled launch.
  beforeSuite: async () => {
    if (autoLaunch) return
    if (resetStrategy === 'per_run') {
      await restartFreshApp()
    } else if (resetStrategy === 'off') {
      // Let restartFreshApp handle all launch branches consistently
      await restartFreshApp()
    }
  },

  // Handle OEM permission sheet if it appears anyway
  before: async () => {
    if (shouldAllowNotifications()) {
      try {
        const pkg = await getAndroidPackageSafe()
        if (pkg) await grantNotificationsInSessionForCurrentUser(pkg).catch(() => {})
        await acceptNotificationsDialogIfPresent(1500).catch(() => {})
      } catch {}
    }
  },

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  beforeTest: async (test: any) => {
    addPerTestAllureMetadata(test)
    if (resetStrategy === 'per_test') {
      await restartFreshApp() // single launch per test when autoLaunch=false
    }
  },

  afterTest: async () => {
    const pkg = await getAndroidPackageSafe()
    await terminateAppSafe(pkg)
  },
}
