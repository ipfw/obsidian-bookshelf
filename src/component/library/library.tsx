import { Input } from '../input/input'
import { CSSProperties, useState } from 'react'
import { Book } from '../../bookshelf/book/book'
import { Gallery } from './view/gallery/gallery'
import { Dropdown, DropdownOption } from '../dropdown/dropdown'
import { BookTable } from './view/table/table'
import styles from './library.module.scss'
import { SortDropdownOption } from './book-sort-options'
import { bookGroupingOptions } from './book-grouping-options'
import { Icon } from '../icon/icon'
import { SlidersHorizontal } from 'lucide-react'
import { Button } from '../button/button'
import { Books } from '../../bookshelf/book/books'
import { ExpressionFactory } from '../../bookshelf/book/search/expression-factory'
import { pluralize } from './pluralize'
import { GroupedData } from '../../bookshelf/book/grouping'
import { BookViewField, BookViewItem } from './book-view-item'
import {
    author,
    duration,
    genres,
    pages,
    progress,
    published,
    rating,
    status,
    tags,
    title,
} from './view/render-functions'
import { BookClickCallback } from '../types'
import { coverWidths, LibraryLayout, ViewType } from './library-layout'

export interface Settings {
    search: string
    list: string | null
    vaultStatus: string | null
    grouping: string | null
    sort: string | null
    view: ViewType
}

export const initialSettings: Settings = {
    search: '',
    list: null,
    vaultStatus: null,
    grouping: null,
    sort: null,
    view: 'gallery',
}

export interface Props {
    settings: Settings
    settingsChanged: (newSettings: Settings) => void
    books: Books
    sortOptions: Array<SortDropdownOption>
    onBookClick: BookClickCallback
    expressionFactory: ExpressionFactory
    layout?: LibraryLayout
}

const viewOptions: Array<DropdownOption<ViewType>> = [
    { value: 'gallery', label: 'Gallery' },
    { value: 'table', label: 'Table' },
]

const bookViewItemFields: { [key in ViewType]: Array<BookViewField> } = {
    gallery: [],
    table: [
        {
            name: 'Title',
            value: title,
        },
        {
            name: 'Author',
            value: author,
        },
        {
            name: 'Published',
            value: published,
        },
        {
            name: 'Pages',
            value: pages,
        },
        {
            name: 'Duration',
            value: duration,
        },
        {
            name: 'Progress',
            value: progress,
        },
        {
            name: 'Rating',
            value: rating,
        },
        {
            name: 'Tags',
            value: tags,
        },
        {
            name: 'Genres',
            value: genres,
        },
        {
            name: 'Status',
            value: status,
        },
    ],
}

function listOptions(books: Books): Array<DropdownOption<string | null>> {
    const lists = Array.from(new Set(books.map((b) => b.metadata.lists).flat())).sort((a, b) => a.localeCompare(b))

    if (lists.length === 0) {
        return []
    }

    return [{ value: null, label: 'All lists' }, ...lists.map((l) => ({ value: l, label: l }))]
}

function vaultStatusOptions(books: Books): Array<DropdownOption<string | null>> {
    const statuses = Array.from(new Set(books.map((b) => b.metadata.vaultStatus).filter((s): s is string => !!s))).sort(
        (a, b) => a.localeCompare(b, 'ru'),
    )

    if (statuses.length === 0) {
        return []
    }

    const options: Array<DropdownOption<string | null>> = [
        { value: null, label: 'Все статусы' },
        ...statuses.map((s) => ({ value: s, label: s })),
    ]
    if (books.map((b) => b.metadata.vaultStatus).some((s) => !s)) {
        options.push({ value: '', label: 'Без статуса' })
    }
    return options
}

function bookViewItem(viewType: ViewType, book: Book): BookViewItem {
    return { book, fields: bookViewItemFields[viewType] }
}

export function Library({
    settings,
    settingsChanged,
    books,
    sortOptions,
    onBookClick,
    expressionFactory,
    layout,
}: Props) {
    const defaultSettings = layout ? { ...initialSettings, view: layout.view } : initialSettings
    const groupingOption = bookGroupingOptions.find((v) => v.value === settings.grouping) || bookGroupingOptions[0]
    const sortOption = sortOptions.find((o) => o.value === settings.sort) || sortOptions[0]
    const lists = listOptions(books)
    const vaultStatuses = vaultStatusOptions(books)
    const ViewComponent = settings.view === 'gallery' ? Gallery : BookTable
    const collapsed = window.innerWidth < 640 || layout?.filters === 'collapsed'
    const NavigationComponent = collapsed ? MobileNavigation : DesktopNavigation
    const reset = () => settingsChanged(defaultSettings)
    const style = (layout ? { '--bookshelf--gallery--column': coverWidths[layout.coverSize] } : {}) as CSSProperties

    let filteredBooks = new Books([])
    try {
        filteredBooks = books
            .matching(expressionFactory.fromQuery({ ...settings, status: null }))
            .filter(
                (book) => settings.vaultStatus === null || (book.metadata.vaultStatus || '') === settings.vaultStatus,
            )
            .sort(sortOption?.compareFn)
    } catch (e) {
        console.error(`Error filtering books`, e)
    }

    const content = () => {
        if (books.length === 0) {
            return (
                <EmptyState
                    headline="No books found"
                    message="Set up Bookshelf or add your first book note to start building your library."
                />
            )
        }

        if (filteredBooks.length === 0) {
            return <EmptyState headline="No books found" message="Try adjusting your search or filters." />
        }

        if (groupingOption.grouped) {
            const groupedBooks = groupingOption.grouped(filteredBooks)

            const groupedBookViewItems: GroupedData<Array<BookViewItem>> = {
                groups: new Map(
                    Array.from(groupedBooks.groups).map(([key, value]) => [
                        key,
                        value.map((book) => bookViewItem(settings.view, book)),
                    ]),
                ),
                nullLabel: groupedBooks.nullLabel,
            }

            return (
                <>
                    <BookCount total={books.length} filtered={filteredBooks.length} />
                    <ViewComponent items={groupedBookViewItems} onBookClick={onBookClick} />
                </>
            )
        }

        return (
            <>
                <BookCount total={books.length} filtered={filteredBooks.length} />
                <ViewComponent
                    items={filteredBooks.map((book) => bookViewItem(settings.view, book))}
                    onBookClick={onBookClick}
                />
            </>
        )
    }

    return (
        <div className={styles.library} style={style}>
            <div className={styles.header}>
                <NavigationComponent
                    settings={settings}
                    settingsChanged={settingsChanged}
                    sortOptions={sortOptions}
                    lists={lists}
                    vaultStatuses={vaultStatuses}
                    reset={reset}
                    modified={JSON.stringify(settings) !== JSON.stringify(defaultSettings)}
                    layout={layout}
                />
            </div>
            <div className={styles.content} role="main">
                {content()}
            </div>
        </div>
    )
}

interface NavigationProps {
    settings: Settings
    settingsChanged: (newSettings: Settings) => void
    sortOptions: Array<SortDropdownOption>
    lists: Array<DropdownOption<string | null>>
    vaultStatuses: Array<DropdownOption<string | null>>
    reset: () => void
    modified: boolean
    layout?: LibraryLayout
}

function DesktopNavigation({
    settings,
    settingsChanged,
    lists,
    vaultStatuses,
    sortOptions,
    reset,
    modified,
    layout,
}: NavigationProps) {
    return (
        <>
            <div className={styles.left}>
                <Input
                    className={styles.search}
                    type="text"
                    placeholder="Search..."
                    value={settings.search}
                    onUpdate={(search) => settingsChanged({ ...settings, search })}
                    autoFocus={layout?.searchAutoFocus ?? true}
                    clearable={true}
                />
                {lists.length > 0 && (
                    <Dropdown
                        label="List"
                        value={settings.list}
                        options={lists}
                        onChange={(o) => settingsChanged({ ...settings, list: o.value })}
                    />
                )}
                {vaultStatuses.length > 0 && (
                    <Dropdown
                        label="Статус карточки"
                        value={settings.vaultStatus}
                        options={vaultStatuses}
                        onChange={(o) => settingsChanged({ ...settings, vaultStatus: o.value })}
                    />
                )}
                <Dropdown
                    label="Grouping"
                    value={settings.grouping}
                    options={bookGroupingOptions}
                    onChange={(o) => settingsChanged({ ...settings, grouping: o.value })}
                />
                <Dropdown
                    label="Sort"
                    value={settings.sort}
                    options={sortOptions}
                    onChange={(o) => settingsChanged({ ...settings, sort: o.value })}
                />
                {modified && <Button text="Reset" onClick={() => reset()} accent={true} />}
            </div>
            <div>
                <Dropdown
                    label="View"
                    value={settings.view}
                    options={viewOptions}
                    onChange={(o) => settingsChanged({ ...settings, view: o.value })}
                />
            </div>
        </>
    )
}

function MobileNavigation({
    settings,
    settingsChanged,
    lists,
    vaultStatuses,
    sortOptions,
    reset,
    modified,
    layout,
}: NavigationProps) {
    const [filtersVisible, setFiltersVisible] = useState(false)

    return (
        <div className={styles.mobileNavigation}>
            <div className={styles.searchBar}>
                <Input
                    className={styles.searchInput}
                    type="text"
                    placeholder="Search..."
                    value={settings.search}
                    onUpdate={(search) => settingsChanged({ ...settings, search })}
                    autoFocus={layout?.searchAutoFocus ?? true}
                    clearable={true}
                />
                <Icon
                    icon={SlidersHorizontal}
                    size={layout ? 'xl' : 'm'}
                    ariaLabel="Filters"
                    onClick={() => setFiltersVisible(!filtersVisible)}
                />
            </div>
            {filtersVisible && (
                <div className={layout ? styles.tabletNavigationFilters : styles.mobileNavigationFilters}>
                    <Dropdown
                        label="View"
                        value={settings.view}
                        options={viewOptions}
                        onChange={(o) => settingsChanged({ ...settings, view: o.value })}
                    />
                    {lists.length > 0 && (
                        <Dropdown
                            label="List"
                            value={settings.list}
                            options={lists}
                            onChange={(o) => settingsChanged({ ...settings, list: o.value })}
                        />
                    )}
                    {vaultStatuses.length > 0 && (
                        <Dropdown
                            label="Статус карточки"
                            value={settings.vaultStatus}
                            options={vaultStatuses}
                            onChange={(o) => settingsChanged({ ...settings, vaultStatus: o.value })}
                        />
                    )}
                    <Dropdown
                        label="Grouping"
                        value={settings.grouping}
                        options={bookGroupingOptions}
                        onChange={(o) => settingsChanged({ ...settings, grouping: o.value })}
                    />
                    <Dropdown
                        label="Sort"
                        value={settings.sort}
                        options={sortOptions}
                        onChange={(o) => settingsChanged({ ...settings, sort: o.value })}
                    />
                    {modified && <Button text="Reset" onClick={() => reset()} accent={true} />}
                </div>
            )}
        </div>
    )
}

function BookCount({ total, filtered }: { total: number; filtered: number }) {
    function message() {
        if (filtered !== total) {
            return `Showing ${pluralize(filtered, 'book')} (out of ${total} total)`
        }

        if (total === 1) {
            return 'Showing the only book in your library'
        }

        return `Showing all ${total} books in your library`
    }

    return <div className={styles.bookCount}>{message()}</div>
}

function EmptyState({ headline, message }: { headline: string; message: string }) {
    return (
        <div>
            <div className={styles.messageContainer}>
                <h1>{headline}</h1>
                <p>{message}</p>
            </div>
        </div>
    )
}
