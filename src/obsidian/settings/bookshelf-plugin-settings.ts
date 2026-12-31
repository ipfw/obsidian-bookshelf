import { VersionedSettings } from './versions/migrated-settings'
import { LibraryLayout } from '../../component/library/library-layout'

export const BOOK_NOTE = 'bookNote'
export const DAILY_NOTE = 'dailyNote'

export const ALL_NOTES = [BOOK_NOTE, DAILY_NOTE] as const

export type NoteType = (typeof ALL_NOTES)[number]

export const VERSION = 20261231

export interface BookshelfPluginSettings extends VersionedSettings {
    booksFolder: string
    bookProperties: {
        title: string
        cover: string
        author: string
        published: string
        pages: string
        tags: string
        rating: string
        lists: string
        comment: string
        links: string
        series: string
        positionInSeries: string
        duration: string
        genre: string
    }
    bookNote: {
        enabled: boolean
        heading: string
        dateFormat: string
        patterns: {
            started: string
            finished: string
            abandoned: string
            paused: string
            absoluteProgress: string
            relativeProgress: string
        }
    }
    dailyNote: {
        enabled: boolean
        heading: string
        patterns: {
            started: string
            finished: string
            abandoned: string
            paused: string
            absoluteProgress: string
            relativeProgress: string
        }
    }
    readingProgress: {
        newEntryLocation: NoteType
    }
    tablet: LibraryLayout
    previousVersion: string
    showReleaseNotes: boolean
}

export const DEFAULT_SETTINGS: BookshelfPluginSettings = {
    settingsVersion: VERSION,
    booksFolder: 'References/Books/',
    bookProperties: {
        title: 'title',
        cover: 'cover',
        author: 'author',
        published: 'published',
        pages: 'pages',
        tags: 'tags',
        rating: 'rating',
        lists: 'lists',
        comment: 'comment',
        links: 'source',
        series: 'series',
        positionInSeries: 'series_number',
        duration: 'duration',
        genre: 'genre',
    },
    bookNote: {
        enabled: true,
        heading: 'Чтение',
        dateFormat: 'yyyy-MM-dd',
        patterns: {
            started: '{date}: Начал',
            finished: '{date}: Прочитал',
            abandoned: '{date}: Бросил',
            paused: '{date}: Отложил',
            absoluteProgress: '{date}: {start}-{end}',
            relativeProgress: '{date}: {end}',
        },
    },
    dailyNote: {
        enabled: true,
        heading: 'Чтение',
        patterns: {
            started: 'Начал {book}',
            finished: 'Прочитал {book}',
            abandoned: 'Бросил {book}',
            paused: 'Отложил {book}',
            absoluteProgress: 'Read {book}: {start}-{end}',
            relativeProgress: 'Read {book}: {end}',
        },
    },
    readingProgress: {
        newEntryLocation: 'bookNote',
    },
    tablet: {
        coverSize: 'large',
        filters: 'collapsed',
        view: 'gallery',
        searchAutoFocus: false,
    },
    previousVersion: '0.0.0',
    showReleaseNotes: true,
}
