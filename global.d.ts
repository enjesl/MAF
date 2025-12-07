/// <reference types="@wdio/globals/types" />
/// <reference types="expect-webdriverio" />

// Some editors/TS setups need this explicit augmentation for async mode
declare namespace WebdriverIOAsync {
    interface Matchers<R, T> {
        toHaveTextContaining(
            text: string | RegExp,
            options?: ExpectWebdriverIO.StringOptions
        ): Promise<R>;
    }
}
