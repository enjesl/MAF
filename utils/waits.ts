import { $ } from '@wdio/globals'
export async function waitForVisible(locator: string, timeout = 15000) {
  const el = await $(locator)
  await el.waitForDisplayed({ timeout })
  return el
}

export async function waitForGone(locator: string, timeout = 15000) {
  const el = await $(locator)
  await el.waitForDisplayed({ reverse: true, timeout })
}

export async function waitForText(locator: string, expected: string, timeout = 15000) {
  const el = await waitForVisible(locator, timeout)
  await el.waitUntil(async () => (await el.getText()).includes(expected), {
    timeout,
    timeoutMsg: `Expected text "${expected}" not found in ${locator}`
  })
  return el
}
