# 📱 Aurora Mobile Automation Framework  
### WebdriverIO + Appium + TypeScript  
> Beginner-friendly setup & execution guide

---

## 🧩 1. Overview  

This framework automates **mobile testing** (Android/iOS) using **WebdriverIO + Appium** with **TypeScript**.  
It’s designed for reusability, scalability, and easy onboarding — using **page object model**, **command repositories**, and **Allure reports**.

---

## ⚙️ 2. Prerequisites  

### 🧰 Required Tools  

| Tool | Version | Notes |
|------|----------|-------|
| Node.js | ≥ 18.x LTS | Verify: `node -v` |
| npm | ≥ 8.x | Verify: `npm -v` |
| Appium | ≥ 2.x | `npm install -g appium` |
| Appium Doctor | latest | `npm install -g appium-doctor` |
| Java JDK | ≥ 11 | Required for Android SDK |
| Android Studio | latest | Emulator & SDK tools |
| Git | latest | Clone repo & version control |
| VS Code | latest | Preferred IDE |

---

### 🌍 Environment Variables  

Ensure these are configured:

```bash
ANDROID_HOME = C:\Users\<username>\AppData\Local\Android\Sdk
JAVA_HOME = C:\Program Files\Java\jdk-11
PATH = %ANDROID_HOME%\platform-tools;%ANDROID_HOME%\tools;%JAVA_HOME%\bin;
```

Verify setup:
```bash
adb devices
java -version
```

---

## 🚀 3. Project Setup  

### Step 1. Clone the Repository
```bash
git clone <repository-url>
cd aurora-mobile-wdio-appium-ts
```

### Step 2. Install Dependencies
```bash
npm install
```

### Step 3. Verify Node Version
```bash
nvm use 18
```

### Step 4. Validate WebdriverIO
```bash
npx wdio config -h
```

---

## 🗂️ 4. Folder Structure  

```
aurora-mobile-wdio-appium-ts/
│
├── config/
│   ├── wdio.local.android.conf.ts
│   ├── wdio.bs.android.conf.ts
│   ├── wdio.bs.ios.conf.ts
│
├── locators/
│   ├── common/
│   │   ├── login.locators.ts
│   │   ├── dashboard.locators.ts
│   └── android/
│   └── ios/
│
├── pages/
│   ├── common/
│   │   ├── login.page.ts
│   │   ├── dashboard.page.ts
│   └── android/
│   └── ios/
│
├── commands/
│   ├── helpers.ts
│   ├── ui.ts
│
├── data/
│   ├── mys/
│   ├── idn/
│   └── vnm/
│
├── tests/
│   ├── flows/
│   │   ├── signin.flow.spec.ts
│   └── specs/
│       ├── profile.spec.ts
│
├── utils/
│   ├── logger.ts
│   ├── envLoader.ts
│   └── allureHelper.ts
│
└── reports/
    └── allure-results/
```

---

## 🧠 5. Framework Core  

### Command Layers
- **helpers.ts** → low-level reusable functions  
- **ui.ts** → UI action wrappers with Allure steps  
  ```ts
  export async function cmdTap(element: WebdriverIO.Element, stepDesc: string) { ... }
  export async function cmdFill(element: WebdriverIO.Element, text: string, stepDesc: string) { ... }
  ```

### Locator Example
```ts
export const LoginLocators = {
  usernameField: '~usernameInput',
  passwordField: '~passwordInput',
  loginButton: '~loginButton',
};
```

### Page Example
```ts
import { LoginLocators } from '../../locators/common/login.locators';
import { cmdTap, cmdFill } from '../../commands/ui';

export class LoginPage {
  async login(username: string, password: string) {
    await cmdFill($(LoginLocators.usernameField), username, 'Enter username');
    await cmdFill($(LoginLocators.passwordField), password, 'Enter password');
    await cmdTap($(LoginLocators.loginButton), 'Tap login button');
  }
}
```

---

## 🧪 6. Running Tests  

### ▶️ Local Android Execution

1. Start Appium server:
   ```bash
   appium
   ```
2. Execute test:
   ```bash
   npx wdio run ./config/wdio.local.android.conf.ts --spec ./tests/flows/signin.flow.spec.ts
   ```

### ☁️ BrowserStack Execution (Android/iOS)

Set environment variables:
```bash
$env:BROWSERSTACK_USERNAME="your_username"
$env:BROWSERSTACK_ACCESS_KEY="your_access_key"
$env:BS_APP="bs://<app_id>"
```

Then run:
```bash
npx wdio run ./config/wdio.bs.android.conf.ts --spec ./tests/flows/signin.flow.spec.ts
```

### 🧾 Run Options

| Command | Description |
|----------|-------------|
| Run specific spec | `--spec ./tests/specs/profile.spec.ts` |
| Run full suite | `npx wdio run ./config/wdio.bs.android.conf.ts` |
| Run test suite folder | `--suite signin` |

---

## 📊 7. Allure Reporting  

### Generate report
```bash
allure generate ./reports/allure-results --clean -o ./reports/allure-report
```

### Open report
```bash
allure open ./reports/allure-report
```

Report includes:
- Step-level screenshots  
- Execution timeline  
- Passed/failed breakdown  
- Device/session info  

---

## 🧰 8. Common Commands  

| Command | Purpose |
|----------|----------|
| `cmdTap()` | Tap mobile element |
| `cmdFill()` | Enter text in input |
| `cmdSwipe()` | Perform swipe gesture |
| `cmdWaitVisible()` | Wait until element visible |
| `cmdAssertText()` | Validate element text |
| `cmdPause()` | Delay between actions |
| `cmdScrollTo()` | Scroll until element visible |

---

## 🌐 9. Environment Configuration  

Define environment-specific data inside `/config/`.

```ts
export const ENV = {
  region: "MYS",
  appPackage: "com.columbia.patient",
  appActivity: "com.columbia.MainActivity",
  deviceName: "Pixel_6_Pro_API_34",
  platformVersion: "14.0"
};
```

---

## 🧱 10. Best Practices  

✅ One locator file per page/screen  
✅ Use `data/` JSON for static values  
✅ Keep reusable methods inside `pages/`  
✅ Add Allure step descriptions  
✅ Use `flows/` for E2E, `specs/` for component tests  
✅ Avoid hardcoded waits – always use `cmdWaitVisible`  

---

## ⚡ 11. Troubleshooting  

| Issue | Resolution |
|--------|-------------|
| `Appium server not found` | Install globally: `npm install -g appium` |
| `No connected devices` | Run `adb devices` and restart emulator |
| `Invalid BrowserStack creds` | Verify `$env` variables |
| `Cannot find spec file` | Check relative path and extension |
| `App not launching` | Validate `appPackage` & `appActivity` values |

---

## 🚀 12. Quick Reference  

| Action | Command |
|--------|----------|
| Install dependencies | `npm install` |
| Start Appium server | `appium` |
| Run local test | `npx wdio run ./config/wdio.local.android.conf.ts --spec ./tests/flows/signin.flow.spec.ts` |
| Run BrowserStack test | `npx wdio run ./config/wdio.bs.android.conf.ts --spec ./tests/flows/signin.flow.spec.ts` |
| Generate Allure report | `allure generate ./reports/allure-results --clean -o ./reports/allure-report` |
| Open report | `allure open ./reports/allure-report` |

---

## 🧭 13. Future Enhancements  

- Parallel execution using WDIO workers  
- CI/CD integration (Azure DevOps / Jenkins)  
- Slack notification on test completion  
- Dynamic data loader  
- Retry logic on failure  

---

## 👨‍💻 Author  
**Aurora QA Automation Team**  
Maintained by: *Nayanajith Premasinghe*  
