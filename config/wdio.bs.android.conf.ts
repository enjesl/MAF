import path from 'path'
import { sharedConfig } from './wdio.shared.conf'
import {
  getAndroidAppUnderTest,
  getResetStrategy,
  shouldAllowNotifications,
  shouldAutoLaunch,
} from '../utils/config'
import {
  restartFreshApp,
  getAndroidPackageSafe,
  terminateAppSafe,
  acceptNotificationsDialogIfPresent,
  grantNotificationsInSessionForCurrentUser,
} from '../utils/device'
import { ensureDirs, writeAllureEnvironment, addPerTestAllureMetadata } from '../utils/report'

/* ────────────────────────────────────────────────────────────────
 * ENV supported:
 *  BROWSERSTACK_USERNAME / BS_USER / BS_USERNAME
 *  BROWSERSTACK_ACCESS_KEY / BS_KEY / BS_ACCESS_KEY
 *  BS_APP or BS_APP_URL or BS_APP_ID  (bs://<app-id>)
 *  BS_BUILD, BS_PROJECT
 *  BS_DEVICES = "Google Pixel 7-13.0,Samsung Galaxy S22 Ultra-12.0"
 *  BS_LOCAL = "true" | "false"
 *  BS_APPIUM_VERSION   ← optional; omitted if unsupported (e.g., 2.11.x)
 *  APP_ACTIVITY_STRICT = "false" to omit appActivity/appPackage
 *  TEST_ENV, REGION
 * ────────────────────────────────────────────────────────────────
 */

function clean(v?: string | null) {
  return (v ?? '').trim()
}

// Credentials (prefer BROWSERSTACK_* but accept BS_* aliases)
const BS_USER =
  clean(process.env.BROWSERSTACK_USERNAME) ||
  clean(process.env.BS_USER) ||
  clean(process.env.BS_USERNAME)
const BS_KEY =
  clean(process.env.BROWSERSTACK_ACCESS_KEY) ||
  clean(process.env.BS_KEY) ||
  clean(process.env.BS_ACCESS_KEY)
if (!BS_USER || !BS_KEY) {
  throw new Error(
    '[wdio.bs.android] Missing BrowserStack credentials. Set BROWSERSTACK_USERNAME & BROWSERSTACK_ACCESS_KEY (or BS_USER & BS_KEY).'
  )
}

// App id
const BS_APP =
  clean(process.env.BS_APP) || clean(process.env.BS_APP_URL) || clean(process.env.BS_APP_ID)
if (!BS_APP) {
  console.warn('[wdio.bs.android] Warning: BS_APP not set. Use bs://<app-id> for app testing.')
}

// Appium version handling
const requestedAppiumVersion = clean(process.env.BS_APPIUM_VERSION)
// BrowserStack currently rejects 2.11.x for Android – omit and let BS choose default.
let resolvedAppiumVersion: string | undefined
if (requestedAppiumVersion) {
  if (/^2\.11\./.test(requestedAppiumVersion) || /^(auto|default)$/i.test(requestedAppiumVersion)) {
    console.warn(
      `[wdio.bs.android] Ignoring BS_APPIUM_VERSION="${requestedAppiumVersion}" for Android. The session will use BrowserStack's default supported Appium version.`
    )
    resolvedAppiumVersion = undefined
  } else {
    resolvedAppiumVersion = requestedAppiumVersion
  }
}

// Suite/device knobs
const appInfo = getAndroidAppUnderTest()
const resetStrategy = getResetStrategy()
const autoLaunchEnv = shouldAutoLaunch()
const autoLaunch = resetStrategy === 'per_test' ? false : autoLaunchEnv
const activityStrict =
  String(process.env.APP_ACTIVITY_STRICT ?? 'true').toLowerCase() !== 'false'

const devicesCsv = clean(process.env.BS_DEVICES) || ''
const deviceEntries = devicesCsv
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const defaultDevices = ['Google Pixel 7-13.0', 'Samsung Galaxy S22 Ultra-12.0']
const devices = deviceEntries.length ? deviceEntries : defaultDevices

const buildName =
  clean(process.env.BS_BUILD) || `Android E2E • ${new Date().toISOString().slice(0, 10)}`
const projectName = clean(process.env.BS_PROJECT) || 'Aurora Mobile'
const enableLocal = String(process.env.BS_LOCAL || 'false').toLowerCase() === 'true'

// Parse "Google Pixel 7-13.0" → { deviceName, osVersion }
function parseBsDevice(d: string) {
  const i = d.lastIndexOf('-')
  return i === -1
    ? { deviceName: d, osVersion: '12.0' }
    : { deviceName: d.slice(0, i), osVersion: d.slice(i + 1) }
}

const capabilities: WebdriverIO.Capabilities[] = devices.map((d, idx) => {
  const { deviceName, osVersion } = parseBsDevice(d)
  return {
    platformName: 'Android',

    // Appium caps
    'appium:automationName': 'UiAutomator2',
    ...(BS_APP ? { 'appium:app': BS_APP } : {}),
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 3600,
    'appium:appWaitPackage': appInfo?.package,
    'appium:appWaitActivity': '*',
    ...(activityStrict && appInfo?.activity
      ? { 'appium:appActivity': appInfo.activity, 'appium:appPackage': appInfo.package }
      : {}),
    'appium:autoLaunch': autoLaunch,

    // BrowserStack options (NO creds here; use top-level user/key)
    'bstack:options': {
      projectName,
      buildName,
      sessionName: `${deviceName} ${osVersion} #${idx + 1}`,
      ...(resolvedAppiumVersion ? { appiumVersion: resolvedAppiumVersion } : {}),
      deviceName,
      osVersion,
      realMobile: true,
      networkLogs: true,
      debug: true,
      appiumLogs: true,
      video: true,
      local: enableLocal,
    },
  }
})

export const config: WebdriverIO.Config = {
  ...sharedConfig,

  // Official BrowserStack endpoint for App Automate
  hostname: 'hub-cloud.browserstack.com',
  port: 443,
  path: '/wd/hub',
  protocol: 'https',

  // Auth at top-level
  user: BS_USER,
  key: BS_KEY,

  // Your patterns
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

  services: [
    [
      'browserstack',
      {
        browserstackLocal: enableLocal,
        opts: {
          // forceLocal: true,
          // localIdentifier: process.env.BS_LOCAL_ID,
        },
      },
    ],
  ],

  capabilities,

  // Hooks
  onPrepare: () => {
    ensureDirs('artifacts/screens', 'allure-results')
    const mask = (v?: string) => (v ? `${v.slice(0, 3)}***${v.slice(-3)}` : 'unset')
    console.log(
      `[wdio.bs.android] Using BrowserStack user=${mask(BS_USER)} key=${mask(
        BS_KEY
      )} app=${BS_APP || 'unset'} hub=hub-cloud.browserstack.com appiumVersion=${
        resolvedAppiumVersion || 'default'
      }`
    )

    writeAllureEnvironment({
      suiteName: 'Android BrowserStack',
      devices,
      appPackage: appInfo?.package,
      appActivity: appInfo?.activity,
      appPath: BS_APP,
      CLEAR_APP: resetStrategy,
      AUTO_LAUNCH: String(autoLaunch),
      APP_ACTIVITY_STRICT: String(activityStrict),
      BROWSERSTACK: 'true',
      BS_BUILD: buildName,
      BS_PROJECT: projectName,
      BS_LOCAL: String(enableLocal),
      TEST_ENV: process.env.TEST_ENV,
      REGION: process.env.REGION,
    })
  },

  beforeSuite: async () => {
    if (autoLaunch) return
    await restartFreshApp()
  },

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
    if (resetStrategy === 'per_test') await restartFreshApp()
  },

  afterTest: async () => {
    const pkg = await getAndroidPackageSafe()
    await terminateAppSafe(pkg)
  },
}
