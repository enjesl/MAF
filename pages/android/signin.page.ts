// pages/common/signin.ts
import { isAndroid } from '../../commands/helpers'
import { SignInAndroidLocators } from '../../locators/android/signin'
import { assertVisible, cmdFill, cmdTap } from '../../commands/ui'

export class SignInPage {
    /** Wait until the Sign In screen label is visible */
    static async waitForLoaded() {
        if (isAndroid()) {
            await assertVisible(SignInAndroidLocators.labelSignin)
            return
        }
        // TODO: iOS locators when available
        throw new Error('SignInPage.waitForLoaded: iOS locators not implemented')
    }

    /** Fill credentials and tap Sign In */
    static async signIn(userId: string, password: string) {
        if (isAndroid()) {
            await cmdFill(SignInAndroidLocators.textfieldUserId, userId)
            await cmdFill(SignInAndroidLocators.textfieldPassword, password)

            // Hide soft keyboard
            try {
                if (await driver.isKeyboardShown()) {
                    await driver.hideKeyboard()
                }
            } catch (err) {
                console.log('Keyboard already hidden or not available')
            }

            await cmdTap(SignInAndroidLocators.buttonSignIn)
            return
        }
        throw new Error('SignInPage.signIn: iOS locators not implemented')
    }

}
