// tests/flows/first-launch.flow.spec.ts
import { OnboardingPage } from '../../pages/android/onboarding.page'

describe('First launch', () => {
    it('handles permission, completes onboarding, and shows Sign In', async () => {
        await OnboardingPage.prepareFirstLaunch({
            maxSteps: 8,
            waitBetweenMs: 200,
            timeoutMs: 6000,
        })
    })
})
