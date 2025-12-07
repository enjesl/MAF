# Aurora Mobile WDIO + Appium (TypeScript)

A minimal, **production-ready** starter aligned with your preferred structure:
- `commands/` two-layer command repo (`helpers.ts`, `ui.ts`) with Allure attachments
- `pages/` with common + platform-specific overrides
- `locators/` split into `common/`, `android/`, `ios/`
- `tests/flows/` and `tests/specs/`
- Multiple WDIO configs: local Android/iOS and BrowserStack Android/iOS

## Prereqs
- Node.js 18+
- Appium 2.x (`npm i -g appium`) and drivers installed (Android: `appium driver install uiautomator2`, iOS: `appium driver install xcuitest`)
- ANDROID_HOME / ANDROID_SDK_ROOT set (Windows/macOS/Linux)

## Setup
```bash
npm i
cp .env.sample .env   # fill UDID / packages and BrowserStack creds if needed
```

## Run (Local Android)
1) Start Appium:
```bash
appium
```
2) In another terminal:
```bash
npm run wdio:android:local
```

## Run (Local iOS)
```bash
appium
npm run wdio:ios:local
```

## Run (BrowserStack)
```bash
# Set BS_USER, BS_KEY, BS_APP_URL in .env
npm run wdio:android:bs
# or
npm run wdio:ios:bs
```

## Allure Report
```bash
npm run allure:serve
```

## Notes
- Capabilities use **W3C** with `appium:` prefix.
- Swap `appium:appPackage` / `appium:appActivity` to your app (already set to sample Aurora values).
- Expand `commands/ui.ts` with more actions (swipe, long-press, back, etc.) as you scale.

## Local parallel execution (Android)
Provide multiple device IDs via `DEVICES`:
```bash
# Windows PowerShell example
$env:DEVICES="emulator-5554,emulator-5556"
npm run wdio:android:local
```
The runner will spawn one capability per device and set `maxInstances` accordingly.

### Installing APK vs. attaching to running app
- Use `APP_PATH` to install an APK.
- Or leave `APP_PATH` empty and set `APP_PACKAGE` + `APP_ACTIVITY` to attach to an already installed app.

## Data resolution (regions → envs → suites → spec)
Priority (first match wins):
1. `data/{REGION}/{TEST_ENV}/dt/{TEST_SUITE}/{SPEC_ID}/{name}.json`
2. `data/{REGION}/{TEST_ENV}/dt/{TEST_SUITE}/{name}.json`
3. `data/{REGION}/{TEST_ENV}/dt/common/{name}.json`
4. `data/{REGION}/dt/{name}.json`
5. `data/dt/{name}.json`

Use it in tests (only in tests):
```ts
import { getSpecId, getTableFor } from '../../utils/data'

const specId = getSpecId(__filename)
const users = getTableFor<{ loginPatients: { msisdn: string; otp: string }[] }>({
  name: 'loginPatients',
  specId,
})
```

**Spec ID** is the current spec file name (e.g., `login.spec.ts`).  
Keep page/command layers free of any JSON reads.


## TypeScript globals
This project uses `@wdio/globals` so you can import WebdriverIO globals explicitly:
```ts
import { browser, driver, $, $$, expect } from '@wdio/globals'
```
This avoids `'Cannot find name driver/browser/$'` errors in TS.
