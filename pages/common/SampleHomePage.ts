import { $, expect } from '@wdio/globals'
import { cmdTap, cmdFill } from '../../commands/ui'
import { CommonLocators as L } from '../../locators/common/common'

export class SampleHomePage {
  async tapOk(): Promise<void> {
    await cmdTap(L.okButton)
  }

  async tapText(text: string): Promise<void> {
    const locator = `android=new UiSelector().text("${text}")`
    await cmdTap(locator)
  }

  async fillSearch(value: string): Promise<void> {
    await cmdFill(L.searchInput, value)
  }


  async expectResultEquals(expected: string): Promise<void> {
    const el = await $(L.resultTitle)
    await el.waitForDisplayed({ timeout: 10000 })
    await expect(el).toHaveText(expected)
  }
}
