// locators/android/onboarding.ts
export const OnboardingAndroidLocators = {
    // App onboarding buttons
    buttonNextOnboarding:
        '//android.widget.Button[@text="Next" or @content-desc="Next" or @resource-id="next"]',
    buttonDoneOnboarding:
        '//android.widget.Button[@text="Done" or @content-desc="Done" or @resource-id="done"]',

    // --- Android OS Location permission dialog variants ---
    // A13+ "While using the app"
    buttonWhileUsingTheApp:
        '//android.widget.Button[@resource-id="com.android.permissioncontroller:id/permission_allow_foreground_only_button"]',

    // A13+ "Only this time"
    buttonOnlyThisTime:
        '//android.widget.Button[@resource-id="com.android.permissioncontroller:id/permission_allow_one_time_button"]',

    // Older generic "Allow"
    buttonAllow:
        '//android.widget.Button[@resource-id="com.android.permissioncontroller:id/permission_allow_button"]',

    // Older generic "Don\'t allow"/"Deny"
    buttonDeny:
        '//android.widget.Button[@resource-id="com.android.permissioncontroller:id/permission_deny_button" or @resource-id="com.android.permissioncontroller:id/permission_deny_and_dont_ask_again_button"]',

    // Text fallbacks (OEM/localized tweaks)
    textWhileUsingFallback: 'android=new UiSelector().textContains("While using")',
    textAllowFallbackCI: 'android=new UiSelector().textMatches("(?i)allow")',
    textOnlyThisTimeFB: 'android=new UiSelector().textContains("Only this time")',

    // Optional: accuracy toggle (A12+ sometimes shows precise/approx)
    accuracyToggle:
        '//android.widget.Switch[@resource-id="com.android.permissioncontroller:id/permission_accuracy_toggle"]',
}
