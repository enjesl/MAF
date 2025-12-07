// utils/report.ts
import fs from 'fs'
import path from 'path'
import allure from '@wdio/allure-reporter'
import type { Status as AllureStatusT } from 'allure-js-commons'
import { Status as AllureStatus } from 'allure-js-commons'
import { getDeviceTag } from './device'
import { driver } from '@wdio/globals' // <-- needed for capabilities access

/** Ensure one or more folders exist (relative to project root) */
export function ensureDirs(...dirs: string[]) {
    for (const d of dirs) {
        try {
            fs.mkdirSync(path.resolve(process.cwd(), d), { recursive: true })
        } catch {
            /* ignore */
        }
    }
}

type AllureEnvBase = {
    outDir?: string
    suiteName?: string
    devices?: string[]
    appPackage?: string
    appActivity?: string
    appPath?: string | null
}

/**
 * Write Allure's run-level Environment panel.
 * Creates (or overwrites) `allure-results/environment.properties`.
 *
 * Accepts the known keys above AND any extra key/value pairs.
 * Undefined values are skipped automatically.
 */
export function writeAllureEnvironment(
    opts: AllureEnvBase & Record<string, string | string[] | null | undefined>
) {
    const outDir = opts.outDir ?? 'allure-results'
    ensureDirs(outDir)

    // Known keys with sensible defaults
    const baseLines: [string, string][] = [
        ['suite', opts.suiteName ?? 'Android Local'],
        ['devices', opts.devices && opts.devices.length ? opts.devices.join(', ') : 'unknown'],
        ['appPackage', (opts.appPackage ?? '') as string],
        ['appActivity', (opts.appActivity ?? '') as string],
        ['appPath', (opts.appPath ?? '') as string],
    ]

    // Extra keys: everything in opts except the known ones + outDir
    const { outDir: _od, suiteName: _sn, devices: _dv, appPackage: _ap, appActivity: _aa, appPath: _pt, ...extra } = opts
    const extraLines: [string, string][] = Object.entries(extra)
        .filter(([, v]) => v !== undefined && v !== null)
        .map(([k, v]) => [k, Array.isArray(v) ? v.join(', ') : String(v)])

    const lines = [...baseLines, ...extraLines]
        .map(([k, v]) => `${k}=${v}`)
        .join('\n')

    try {
        fs.writeFileSync(
            path.join(path.resolve(process.cwd(), outDir), 'environment.properties'),
            lines
        )
    } catch {
        /* ignore */
    }
}

/**
 * Attach per-test metadata so parallel device runs show as separate items in Allure.
 * - Adds a unique Test ID: <slug(test title | idPrefix+title)>_<deviceTag>
 * - Adds convenience labels: device / deviceName / android
 * - Optionally adds a parameter row in the test view
 */
export function addPerTestAllureMetadata(
    test?: { title?: string },
    opts?: { idPrefix?: string }
) {
    try {
        const deviceTag = getDeviceTag()
        const title = String(test?.title ?? 'test')
        const base = opts?.idPrefix ? `${opts.idPrefix}_${title}` : title
        const slug = base
            .toLowerCase()
            .replace(/[^\w]+/g, '-')
            .replace(/^-+|-+$/g, '')

        const testId = `${slug}_${deviceTag}`
        allure.addTestId(testId)

        const caps: any = (driver as any).capabilities ?? {}
        allure.addLabel('device', String(deviceTag))
        if (caps['appium:platformVersion']) {
            allure.addLabel('android', String(caps['appium:platformVersion']))
        }
        if (caps['appium:deviceName'] ?? caps.deviceName) {
            allure.addLabel('deviceName', String(caps['appium:deviceName'] ?? caps.deviceName))
        }

        ; (allure as any).addParameter?.('Device', String(deviceTag))
    } catch {
        /* ignore reporter errors */
    }
}

/* ----------------- Small convenience wrappers ----------------- */

/** Safe label adder */
export function addLabel(name: string, value: string) {
    try {
        allure.addLabel(name, value)
    } catch {
        /* ignore */
    }
}

/** Safe attachment adder */
export function attach(name: string, content: string | Buffer, type: string = 'text/plain') {
    try {
        allure.addAttachment(name, content, type)
    } catch {
        /* ignore */
    }
}

/** Safe step start */
export function startStep(name: string) {
    try {
        allure.startStep(name)
    } catch {
        /* ignore */
    }
}

/** Allow string statuses or the Allure enum; never cast undefined */
type StringStatus = 'passed' | 'failed' | 'broken' | 'skipped'

function toAllureStatus(s?: StringStatus | AllureStatusT): AllureStatusT {
    if (s === undefined) return AllureStatus.PASSED
    if (typeof s === 'string') {
        switch (s) {
            case 'passed': return AllureStatus.PASSED
            case 'failed': return AllureStatus.FAILED
            case 'broken': return AllureStatus.BROKEN
            case 'skipped': return AllureStatus.SKIPPED
            default: return AllureStatus.PASSED
        }
    }
    return s
}

export function endStep(status?: StringStatus | AllureStatusT): void {
    try {
        const mapped = toAllureStatus(status)
        allure.endStep(mapped)
    } catch {
        /* ignore */
    }
}
