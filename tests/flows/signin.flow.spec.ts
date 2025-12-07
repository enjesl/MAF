// tests/flows/signin.flow.spec.ts
import { getTableFor, getSpecId } from '../../utils/data'
import { HomePage } from '../../pages/android/home.page'
import { SignInPage } from '../../pages/android/signin.page'
import { OnboardingPage } from '../../pages/android/onboarding.page'

type LoginPatient = { fullName: string; userId: string; password: string }

let patients: LoginPatient[] = []

// Load data for this spec (dt/<specId>/loginPatients.json → suite → common)
try {
    const raw = getTableFor<unknown>({ name: 'loginPatients', specId: getSpecId(__filename) })
    if (Array.isArray(raw)) patients = raw as LoginPatient[]
} catch {
    // no data found → suite will skip
}

describe('Flow: Patient Sign In', function () {
    before(async function () {
        if (!patients.length) this.skip()
        // Onboarding is idempotent; does nothing if already completed
        await OnboardingPage.prepareFirstLaunch()
    })

    patients.forEach((p, i) => {
        it(`signs in and verifies greeting [${i}] ${p.userId}`, async () => {
            await HomePage.tapSignIn()
            await SignInPage.waitForLoaded()
            await SignInPage.signIn(p.userId, p.password)
            await HomePage.assertGreeting(p.fullName)
        })
    })
})
