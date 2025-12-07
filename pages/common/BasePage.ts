import { driver } from '@wdio/globals'
export class BasePage {
  async isAndroid() { return driver.isAndroid }
  async isIOS() { return driver.isIOS }
}
