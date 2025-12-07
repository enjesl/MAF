// locators/android/home.ts

// Utility to safely build XPath literals that handle both single and double quotes
const xpathLiteral = (s: string): string => {
    if (!s.includes("'")) return `'${s}'`
    if (!s.includes('"')) return `"${s}"`
    // if it has both quote types, build concat('a', "'", 'b', '"', 'c')
    return 'concat(' + s.split("'").map(p => `'${p}'`).join(`, "'", `) + ')'
}

export const HomeAndroidLocators = {
    // ===== Onboarding =====
    buttonNextOnboarding: '//android.widget.Button[@content-desc="Next"]',
    buttonDoneOnboarding: '//android.widget.Button[@content-desc="Done"]',

    // ===== Authentication =====
    buttonSignin: '//android.widget.Button[@content-desc="Sign In"]',

    // ===== Profile Section =====
    iconProfile: '//android.widget.Button[@content-desc="Profile"]',

    // Exact greeting match: e.g. "Hello Mr James Potter"
    labelProfileGreeting: (fullName: string) =>
        `//android.view.View[@content-desc=${xpathLiteral(`Hello ${fullName}`)}]`,

    // Any greeting that starts with "Hello "
    labelProfileGreetingAny:
        '//android.view.View[starts-with(normalize-space(@content-desc),"Hello ")]',

    // ===== Home Header Actions =====
    iconbuttonNotification: '//android.widget.Button[@content-desc="Notifications"]',
    iconbuttonContactUs: '//android.widget.Button[@content-desc="Contact Us"]',
    buttonfieldSearch: '//android.view.View[@resource-id="home-search-doctor"]',

    // ===== Our Services Section =====
    labelOurService: '//android.view.View[@content-desc="Our Services"]',
    buttonHospitals: '//android.widget.ImageView[@content-desc="Hospitals"]',
    buttonDoctors: '//android.widget.ImageView[@content-desc="Doctors"]',
    buttonPhysiotherapists: '//android.widget.ImageView[@content-desc="Physiotherapists"]',
    buttonDietitians: '//android.widget.ImageView[@content-desc="Dietitians"]',

    // ===== Upcoming Appointments Section =====
    linkUpComingAppoinmentSeeAll: '(//android.widget.Button[@content-desc="See all"])[1]',
}
