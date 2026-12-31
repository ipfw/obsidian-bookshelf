import { BookshelfPluginSettings, DEFAULT_SETTINGS } from './bookshelf-plugin-settings'
import { VersionedSettings } from './versions/migrated-settings'

type SettingsTree = { [key: string]: unknown }

/** Defaults of the original plugin that differ from the defaults of this build */
const ORIGINAL_DEFAULTS = {
    booksFolder: 'Books',
    bookProperties: {
        links: 'links',
        positionInSeries: 'position-in-series',
    },
    bookNote: {
        heading: 'Reading Journey',
        patterns: {
            started: '{date}: Started',
            finished: '{date}: Finished',
            abandoned: '{date}: Abandoned',
        },
    },
    dailyNote: {
        heading: 'Reading',
        patterns: {
            started: 'Started {book}',
            finished: 'Finished {book}',
            abandoned: 'Abandoned {book}',
        },
    },
}

function isTree(value: unknown): value is SettingsTree {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function replaced(settings: SettingsTree, original: SettingsTree, personal: SettingsTree): SettingsTree {
    const result = { ...settings }

    for (const [key, originalValue] of Object.entries(original)) {
        const value = result[key]

        if (isTree(originalValue)) {
            if (isTree(value)) {
                result[key] = replaced(value, originalValue, personal[key] as SettingsTree)
            }
        } else if (value === originalValue) {
            result[key] = personal[key]
        }
    }

    return result
}

/**
 * Plugin settings aren't synced between devices. A device that still uses the defaults of the original plugin gets the
 * defaults of this build once. Values changed by the user are kept.
 */
export function withPersonalDefaults(settings: VersionedSettings): VersionedSettings {
    if (Object.keys(settings).length === 0 || (settings.settingsVersion || 0) >= DEFAULT_SETTINGS.settingsVersion!) {
        return settings
    }

    return {
        ...replaced(
            settings as SettingsTree,
            ORIGINAL_DEFAULTS,
            DEFAULT_SETTINGS as BookshelfPluginSettings & SettingsTree,
        ),
        settingsVersion: DEFAULT_SETTINGS.settingsVersion,
    }
}
