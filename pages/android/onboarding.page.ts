// pages/android/onboarding.page.ts
import { cmdTap, assertVisible } from '../../commands/ui'
import { waitForDisplayed } from '../../commands/helpers'
import { CommonAndroidLocators } from '../../locators/android/common'
import { HomeAndroidLocators } from '../../locators/android/home'
import { OnboardingAndroidLocators } from '../../locators/android/onboarding'

type OnboardingOptions = {
    /** max loop iterations to avoid infinite scrolls */
    maxSteps?: number
    /** time to wait between checks/clicks */
    waitBetweenMs?: number
    /** per-step timeout when waiting for visibility */
    timeoutMs?: number
}

export class OnboardingPageAndroid {
    /**
     * Tap your app's own "Turn On Location" button if your UI shows it.
     * Safe to call; no-op if not visible.
     */
    async handleLocationTurnOnIfPresent(timeoutMs = 3000): Promise<void> {
        const locator = CommonAndroidLocators.buttonLocationTurnOn
        const exists = await this.isDisplayed(locator, timeoutMs)
        if (exists) {
            await cmdTap(locator, { timeoutMs })
        }
    }

    /**
     * Handle the OS Location permission sheet if it appears.
     * Prefers "While using the app" (foreground only), otherwise falls back to "Allow"/"Only this time".
     * Safe to call any time; it only acts when something is visible.
     */
    async handleSystemLocationPermissionIfPresent(timeoutMs = 4000): Promise<boolean> {
        const deadline = Date.now() + timeoutMs

        const candidates: string[] = [
            OnboardingAndroidLocators.buttonWhileUsingTheApp, // A13+
            OnboardingAndroidLocators.buttonAllow,            // Older generic "Allow"
            OnboardingAndroidLocators.buttonOnlyThisTime,     // A13+ one-time
            OnboardingAndroidLocators.textWhileUsingFallback, // text fallback
            OnboardingAndroidLocators.textOnlyThisTimeFB,     // text fallback
            OnboardingAndroidLocators.textAllowFallbackCI,    // case-insensitive "Allow"
        ]

        while (Date.now() < deadline) {
            for (const sel of candidates) {
                const visible = await this.isDisplayed(sel, 750)
                if (visible) {
                    await cmdTap(sel, { timeoutMs: 3000 })
                    // Some builds show accuracy toggle then an "Allow" button
                    await this.handleAccuracyToggleIfPresent(1500)
                    return true
                }
            }
            await browser.pause(150)
        }
        return false
    }

    /** Optional: if the accuracy toggle appears, just accept defaults and continue */
    private async handleAccuracyToggleIfPresent(timeoutMs = 1500) {
        const toggle = OnboardingAndroidLocators.accuracyToggle
        const allow = OnboardingAndroidLocators.buttonAllow

        if (await this.isDisplayed(toggle, timeoutMs)) {
            // default is typically Precise=ON; just continue by tapping "Allow" if present
            if (await this.isDisplayed(allow, 1000)) {
                await cmdTap(allow, { timeoutMs: 2000 })
            }
        }
    }

    /**
     * Tap "Next" repeatedly until the "Done" button appears, then tap "Done".
     * If neither button is visible, the method exits gracefully.
     */
    async completeOnboardingIfPresent(opts: OnboardingOptions = {}): Promise<void> {
        const {
            maxSteps = 8,
            waitBetweenMs = 250,
            timeoutMs = 5000,
        } = opts

        const next = OnboardingAndroidLocators.buttonNextOnboarding
        const done = OnboardingAndroidLocators.buttonDoneOnboarding

        // Fast-path: if Done is already visible, tap it and return
        if (await this.isDisplayed(done, 1500)) {
            await cmdTap(done, { timeoutMs })
            return
        }

        // If Next is visible, loop until Done shows up or we exhaust steps
        let steps = 0
        while (steps < maxSteps) {
            const doneNow = await this.isDisplayed(done, 700)
            if (doneNow) break

            const nextNow = await this.isDisplayed(next, 700)
            if (!nextNow) break

            await cmdTap(next, { timeoutMs })
            await browser.pause(waitBetweenMs)

            // Some apps trigger the OS location prompt mid-onboarding
            await this.handleSystemLocationPermissionIfPresent(1500)

            steps++
        }

        // If Done is visible now, finish onboarding
        if (await this.isDisplayed(done, 1500)) {
            await cmdTap(done, { timeoutMs })
        }
    }

    /**
     * A second guard for flows where "Next" may reappear (e.g., a second slide set).
     * Re-uses the same logic and finally asserts that "Sign In" is visible.
     */
    async finishOnboardingAndVerifySignin(opts: OnboardingOptions = {}): Promise<void> {
        await this.completeOnboardingIfPresent(opts)
        await this.completeOnboardingIfPresent(opts) // guard: if Next appeared again

        const signIn = HomeAndroidLocators.buttonSignin
        await assertVisible(signIn, { timeoutMs: opts.timeoutMs ?? 8000 })
    }

    /**
     * One-call setup for a fresh install / first launch:
     * - Handle your app's "Turn On Location" prompt
     * - Handle the OS Location permission dialog (tap "While using the app")
     * - Complete onboarding and verify "Sign In"
     */
    async prepareFirstLaunch(opts: OnboardingOptions = {}): Promise<void> {
        // 1) Your app's in-app prompt (if any)
        await this.handleLocationTurnOnIfPresent(3000)

        // 2) Android OS location sheet (several variants)
        await this.handleSystemLocationPermissionIfPresent(4000)

        // 3) Finish onboarding flow
        await this.finishOnboardingAndVerifySignin(opts)
    }

    /**
     * Utility: soft visibility check that won't throw on timeouts.
     * Returns true if the element becomes displayed within the timeout.
     */
    private async isDisplayed(locator: string, timeoutMs = 0): Promise<boolean> {
        try {
            if (timeoutMs > 0) {
                const el = await waitForDisplayed(locator, timeoutMs)
                return await el.isDisplayed()
            }
            const el = await $(locator)
            return await el.isDisplayed()
        } catch {
            return false
        }
    }
}

// singleton export (optional)
export const OnboardingPage = new OnboardingPageAndroid()
