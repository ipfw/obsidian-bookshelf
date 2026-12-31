import { beforeEach, describe, expect, test, vi } from 'vitest'
import userEvent, { UserEvent } from '@testing-library/user-event'
import { waitFor } from '@testing-library/dom'
import { Book } from '../../bookshelf/book/book'
import { BookBuilder } from '../../support/book-builder'
import { initialSettings, Library, Props } from './library'
import { cleanup, render, screen } from '@testing-library/react'
import { LibraryLayout } from './library-layout'
import { SortDropdownOption } from './book-sort-options'
import { Books } from '../../bookshelf/book/books'
import { ExpressionFactory } from '../../bookshelf/book/search/expression-factory'
import { parser } from '../../bookshelf/book/search/parser'
import { position } from '../../bookshelf/reading-journey/position/position'

const onBookClick = vi.fn()
let user: UserEvent

function renderLibrary(props: Partial<Props>): void {
    render(
        <Library
            settings={props.settings || initialSettings}
            settingsChanged={props.settingsChanged || vi.fn()}
            books={props.books || new Books([])}
            sortOptions={props.sortOptions || [{ value: '', label: '', compareFn: () => 0 }]}
            onBookClick={props.onBookClick || onBookClick}
            expressionFactory={new ExpressionFactory(parser())}
            layout={props.layout}
        />,
    )
}

beforeEach(() => {
    user = userEvent.setup()
})

describe('Empty library', () => {
    beforeEach(() => {
        renderLibrary({ books: new Books([]) })
    })

    test('has no books', () => {
        expect(cardTitles()).toEqual([])
    })

    test('shows message', () => {
        expect(mainContent()).toHaveTextContent('No books found')
        expect(mainContent()).toHaveTextContent(
            'Set up Bookshelf or add your first book note to start building your library.',
        )
    })
})

describe('Library', () => {
    test('should show all books', async () => {
        renderLibrary({ books: new Books([book('Algorithms'), book('Refactoring')]) })

        await waitFor(() => expect(cardTitles()).toEqual(['Algorithms', 'Refactoring']))
    })
})

describe('Progress bar', () => {
    const reading = new BookBuilder().withStatus('reading')

    test('is shown if progress was tracked', () => {
        const book = reading.with('pages', 200).withLastPosition(position(50)).build()
        renderLibrary({ books: new Books([book]) })

        expect(mainContent()).toHaveTextContent('25%')
    })

    test('is hidden if no progress was tracked', () => {
        renderLibrary({ books: new Books([reading.build()]) })

        expect(mainContent()).not.toHaveTextContent('%')
    })
})

describe('Tablet layout', () => {
    const books = new Books([book('Algorithms')])
    const layout: LibraryLayout = { coverSize: 'large', filters: 'collapsed', view: 'gallery', searchAutoFocus: false }

    test('hides filters behind a button', async () => {
        renderLibrary({ books, layout })
        expect(screen.queryByLabelText('Sort')).toBeNull()

        await user.click(screen.getByLabelText('Filters'))

        expect(screen.getByLabelText('Sort')).toBeInTheDocument()
    })

    test('can show all filters', () => {
        renderLibrary({ books, layout: { ...layout, filters: 'expanded' } })

        expect(screen.getByLabelText('Sort')).toBeInTheDocument()
        expect(screen.queryByLabelText('Filters')).toBeNull()
    })

    test.each(['expanded', 'collapsed'] as const)('controls search focus with %s filters', (filters) => {
        renderLibrary({ books, layout: { ...layout, filters } })
        expect(screen.getByPlaceholderText('Search...')).not.toHaveFocus()

        cleanup()

        renderLibrary({ books, layout: { ...layout, filters, searchAutoFocus: true } })
        expect(screen.getByPlaceholderText('Search...')).toHaveFocus()
    })

    test.each([
        ['small', '120px'],
        ['medium', '150px'],
        ['large', '200px'],
    ] as const)('uses %s covers', (coverSize, width) => {
        renderLibrary({ books, layout: { ...layout, coverSize } })

        expect(mainContent().parentElement?.style.getPropertyValue('--bookshelf--gallery--column')).toBe(width)
    })

    test('resets to the view chosen for tablets', async () => {
        const settingsChanged = vi.fn()
        const tableLayout: LibraryLayout = { ...layout, filters: 'expanded', view: 'table' }
        renderLibrary({ books, layout: tableLayout, settingsChanged, settings: { ...initialSettings, search: 'a' } })

        await user.click(screen.getByText('Reset'))

        expect(settingsChanged).toHaveBeenCalledWith({ ...initialSettings, view: 'table' })
    })

    test('does not affect other devices', () => {
        renderLibrary({ books })

        expect(screen.getByLabelText('Sort')).toBeInTheDocument()
        expect(screen.getByPlaceholderText('Search...')).toHaveFocus()
        expect(mainContent().parentElement?.style.getPropertyValue('--bookshelf--gallery--column')).toBe('')
    })
})

describe('Vault status filter', () => {
    const books = new Books([
        new BookBuilder().with('title', 'Finished book').with('vaultStatus', 'прочитано').build(),
        new BookBuilder().with('title', 'Postponed book').with('vaultStatus', 'отложено').build(),
        new BookBuilder().with('title', 'Unmarked book').build(),
    ])

    test.each([1024, 400])('is the only status filter at window width %d', async (width) => {
        vi.stubGlobal('innerWidth', width)
        renderLibrary({ books })
        const filterIcon = document.querySelector('.lucide-sliders-horizontal')
        if (filterIcon) {
            await user.click(filterIcon)
        }

        expect(screen.getByLabelText('Статус карточки')).toBeInTheDocument()
        expect(screen.queryByLabelText('Reading status')).toBeNull()
        vi.unstubAllGlobals()
    })

    test('shows only books with the selected YAML status', () => {
        renderLibrary({ settings: { ...initialSettings, vaultStatus: 'отложено' }, books })
        expect(cardTitles()).toEqual(['Postponed book'])
    })

    test('offers the statuses found in notes and an option for books without status', () => {
        renderLibrary({ books })
        const select = screen.getByLabelText('Статус карточки') as HTMLSelectElement
        expect(Array.from(select.options).map((option) => option.label)).toEqual([
            'Все статусы',
            'отложено',
            'прочитано',
            'Без статуса',
        ])
    })
})

describe('Search', () => {
    test.each([
        ['web', ['Web Components in Action', 'Web Accessibility Cookbook']],
        ['action', ['BDD in Action', 'Web Components in Action']],
        ['in', ['BDD in Action', 'Into Thin Air', 'Web Components in Action']],
    ])('Searching for "%s" should show the following books: %s', async (query, expected) => {
        renderLibrary({
            settings: {
                ...initialSettings,
                search: query,
            },
            books: new Books([
                book('BDD in Action'),
                book('Into Thin Air'),
                book('Web Components in Action'),
                book('Web Accessibility Cookbook'),
            ]),
        })

        expect(cardTitles()).toEqual(expected)
    })

    test('should show a message if no books match the query', async () => {
        renderLibrary({
            settings: {
                ...initialSettings,
                search: 'foobar',
            },
            books: new Books([
                book('BDD in Action'),
                book('Into Thin Air'),
                book('Web Components in Action'),
                book('Web Accessibility Cookbook'),
            ]),
        })

        expect(mainContent()).toHaveTextContent('No books found')
        expect(mainContent()).toHaveTextContent('Try adjusting your search or filters.')
    })
})

describe('Sorting', () => {
    const books = new Books([book('Pet Sematary'), book('Of Mice and Men'), book('Animal Farm')])

    const sortOptions: Array<SortDropdownOption> = [
        {
            value: 'asc',
            label: 'asc',
            compareFn: (a, b) => a.metadata.title.localeCompare(b.metadata.title),
        },
        {
            value: 'desc',
            label: 'desc',
            compareFn: (a, b) => b.metadata.title.localeCompare(a.metadata.title),
        },
    ]

    test('Books should be ordered by first sort option by default', async () => {
        renderLibrary({ books, sortOptions })

        await waitFor(() => expect(cardTitles()).toEqual(['Animal Farm', 'Of Mice and Men', 'Pet Sematary']))
    })

    test('Books should be ordered by selected sort option', async () => {
        renderLibrary({ settings: { ...initialSettings, sort: 'desc' }, books, sortOptions })

        expect(cardTitles()).toEqual(['Pet Sematary', 'Of Mice and Men', 'Animal Farm'])
    })
})

describe('Clicking on a book cover', () => {
    test('should call callback', async () => {
        const intoThinAir = book('Into Thin Air')
        renderLibrary({ books: new Books([intoThinAir]) })

        await user.click(await screen.findByLabelText('Into Thin Air'))

        expect(onBookClick).toHaveBeenCalledWith(intoThinAir, expect.anything())
    })
})

test('Lists should be sorted alphabetically', () => {
    const books = new Books([
        new BookBuilder().with('lists', ['2000s', 'Thrillers']).build(),
        new BookBuilder().with('lists', ['1980s', 'travel']).build(),
        new BookBuilder().with('lists', ['1990s', 'Action']).build(),
        new BookBuilder().with('lists', ['1990s', 'adult']).build(),
    ])
    renderLibrary({ books })

    const select = screen.getByLabelText('List') as HTMLSelectElement

    expect(Array.from(select.options).map((o) => o.label)).toEqual([
        'All lists',
        '1980s',
        '1990s',
        '2000s',
        'Action',
        'adult',
        'Thrillers',
        'travel',
    ])
})

function mainContent(): Element {
    return screen.getByRole('main')
}

function cardTitles(): Array<string> {
    const items = screen.queryAllByRole('listitem')

    return items.map((i) => activeDocument.getElementById(i.getAttribute('aria-labelledby') || '')?.textContent || '')
}

function book(title: string): Book {
    return new BookBuilder().with('title', title).build()
}
