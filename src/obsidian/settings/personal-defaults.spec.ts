import { describe, expect, test } from 'vitest'
import { withPersonalDefaults } from './personal-defaults'
import { DEFAULT_SETTINGS } from './bookshelf-plugin-settings'

const original = {
    settingsVersion: 20250408,
    booksFolder: 'Books',
    bookProperties: { title: 'title', links: 'links', series: 'series', positionInSeries: 'position-in-series' },
    bookNote: {
        enabled: true,
        heading: 'Reading Journey',
        patterns: { started: '{date}: Started', finished: '{date}: Finished', abandoned: '{date}: Abandoned' },
    },
    dailyNote: {
        enabled: false,
        heading: 'Reading',
        patterns: { started: 'Started {book}', finished: 'Finished {book}', abandoned: 'Abandoned {book}' },
    },
    previousVersion: '0.22.1',
}

describe('Personal defaults', () => {
    test('replace the defaults of the original plugin', () => {
        expect(withPersonalDefaults(original)).toEqual({
            settingsVersion: DEFAULT_SETTINGS.settingsVersion,
            booksFolder: 'References/Books/',
            bookProperties: { title: 'title', links: 'source', series: 'series', positionInSeries: 'series_number' },
            bookNote: {
                enabled: true,
                heading: 'Чтение',
                patterns: { started: '{date}: Начал', finished: '{date}: Прочитал', abandoned: '{date}: Бросил' },
            },
            dailyNote: {
                enabled: false,
                heading: 'Чтение',
                patterns: { started: 'Начал {book}', finished: 'Прочитал {book}', abandoned: 'Бросил {book}' },
            },
            previousVersion: '0.22.1',
        })
    })

    test('keep values changed by the user', () => {
        const changed = { ...original, booksFolder: 'My books', bookNote: { ...original.bookNote, heading: 'Log' } }

        expect(withPersonalDefaults(changed)).toMatchObject({
            booksFolder: 'My books',
            bookNote: { heading: 'Log', patterns: { started: '{date}: Начал' } },
        })
    })

    test('are applied only once', () => {
        const migrated = { ...original, settingsVersion: DEFAULT_SETTINGS.settingsVersion }

        expect(withPersonalDefaults(migrated)).toBe(migrated)
    })

    test('leave empty and incomplete settings alone', () => {
        expect(withPersonalDefaults({})).toEqual({})
        expect(withPersonalDefaults({ settingsVersion: 20250408 })).toEqual({
            settingsVersion: DEFAULT_SETTINGS.settingsVersion,
        })
    })
})
