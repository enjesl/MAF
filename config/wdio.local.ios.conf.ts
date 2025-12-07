import { sharedConfig } from './wdio.shared.conf'

// For iOS, parallel via multiple caps can be added similarly if you have multiple simulators/real devices.
export const config: WebdriverIO.Config = {
  ...sharedConfig,
  maxInstances: 1,
  services: [['appium', { command: 'appium' }]],
  capabilities: [{
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:deviceName': process.env.IOS_DEVICE || 'iPhone 15',
    'appium:platformVersion': process.env.IOS_VERSION || '17.5',
    'appium:bundleId': process.env.IOS_BUNDLE_ID || 'com.company.app',
    'appium:noReset': true,
    'appium:newCommandTimeout': 3600
  }]
}
