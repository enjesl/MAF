import { $, driver } from '@wdio/globals'
import { isAndroid } from './device'

export async function swipeUp(pct = 0.7) {
  const { height, width } = await driver.getWindowSize()
  const startX = Math.floor(width / 2)
  const startY = Math.floor(height * 0.8)
  const endY = Math.floor(height * (0.8 - pct))
  await driver.performActions([{
    type: 'pointer',
    id: 'finger1',
    parameters: { pointerType: 'touch' },
    actions: [
      { type: 'pointerMove', duration: 0, x: startX, y: startY },
      { type: 'pointerDown', button: 0 },
      { type: 'pause', duration: 200 },
      { type: 'pointerMove', duration: 600, x: startX, y: endY },
      { type: 'pointerUp', button: 0 }
    ]
  }])
  await driver.releaseActions()
}

export async function scrollToText(text: string, maxSwipes = 5) {
  if (await isAndroid()) {
    // UiAutomator scroll if available
    const selector = `android=new UiScrollable(new UiSelector().scrollable(true)).scrollTextIntoView("${text}")`
    try {
      return await $(selector)
    } catch {
      // fallback to manual swipes
    }
  }
  for (let i=0;i<maxSwipes;i++) {
    try {
      const el = await $(`//*[@text='${text}' or @label='${text}']`)
      if (await el.isDisplayed()) return el
    } catch {}
    await swipeUp(0.6)
  }
  throw new Error(`Text "${text}" not found after scrolling`)
}

export async function tapByText(text: string) {
  const el = await $(`//*[@text='${text}' or @label='${text}']`)
  await el.waitForDisplayed({ timeout: 10000 })
  await el.click()
}
