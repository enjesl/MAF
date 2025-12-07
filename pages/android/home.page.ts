// pages/common/home.ts
import { isAndroid } from '../../commands/helpers'
import { HomeAndroidLocators } from '../../locators/android/home'
import { cmdTap, assertVisible } from '../../commands/ui'

export class HomePage {
    /** Tap the "Sign In" button on Home */
    static async tapSignIn() {
        if (isAndroid()) {
            await cmdTap(HomeAndroidLocators.buttonSignin)
            return
        }
        // TODO: iOS locators when available
        throw new Error('HomePage.tapSignIn: iOS locators not implemented')
    }

    /** Assert the greeting label equals "Hello <fullName>" */
    static async assertGreeting(fullName: string) {
        if (isAndroid()) {
            // Option A: strict match "Hello <fullName>"
            const greeting = HomeAndroidLocators.labelProfileGreeting(fullName)
            await assertVisible(greeting)
            return
        }
        // TODO: iOS locators when available
        throw new Error('HomePage.assertGreeting: iOS locators not implemented')
    }
}
