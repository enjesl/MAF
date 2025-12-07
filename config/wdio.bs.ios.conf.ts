import { sharedConfig } from './wdio.shared.conf'

const user = process.env.BS_USER
const key = process.env.BS_KEY

export const config: WebdriverIO.Config = {
  ...sharedConfig,
  hostname: 'hub.browserstack.com',
  user, key,
  services: [],
  capabilities: [{
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:app': process.env.BS_APP_URL,
    'appium:deviceName': 'iPhone 15',
    'appium:platformVersion': '17',
    'bstack:options': {
      projectName: 'Aurora Mobile',
      buildName: 'iOS Build',
      sessionName: 'Sample Spec',
    }
  }]
}
