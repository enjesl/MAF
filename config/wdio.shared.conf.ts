// config/wdio.shared.conf.ts
import type { Options } from '@wdio/types'

export const sharedConfig: Omit<Options.Testrunner, 'capabilities' | 'specs'> = {
  runner: 'local',
  framework: 'mocha',
  maxInstances: 1,
  logLevel: 'info',
  reporters: [
    'spec',
    ['allure', {
      outputDir: 'allure-results',
      addConsoleLogs: true,                 // keep if you like console logs attached
      disableWebdriverStepsReporting: true, // 🔕 hides findElement/isElementDisplayed/etc.
      disableWebdriverScreenshotsReporting: true, // 🔕 avoids auto screenshot spam
      // useCucumberStepReporter: false,    // not needed for mocha
    }],
  ],
  mochaOpts: { timeout: 120000 },
}
