import { describe, expect, test, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { BookDetails } from './book-details'
import { BookBuilder } from '../../support/book-builder'
import userEvent from '@testing-library/user-event'
import { position } from '../../bookshelf/reading-journey/position/position'
import { fireEvent } from '@testing-library/dom'

const openLink = vi.fn()
const addProgress = vi.fn()
const openBook = vi.fn()

const defaultProps = { openLink, addProgress, openBook, dateFormat: 'yyyy-MM-dd', seriesBooks: [] }

describe('Reading progress', () => {
    test('Hide "Finish (and track remaining progress)" action if total pages is not known', () => {
        const book = new BookBuilder().build()
        render(<BookDetails {...defaultProps} book={book} />)

        expect(availableActions()).toEqual(['Read', 'Start', 'Pause', 'Abandon', 'Finish'])
    })

    test('Show "Finish (and track remaining progress)" action if total pages is known', () => {
        const book = new BookBuilder().with('pages', 200).build()
        render(<BookDetails {...defaultProps} book={book} />)

        expect(availableActions()).toEqual([
            'Read',
            'Start',
            'Pause',
            'Abandon',
            'Finish',
            'Finish (and track remaining progress)',
        ])
    })

    test('Prevent tracking without end page', async () => {
        const book = new BookBuilder().build()
        render(<BookDetails {...defaultProps} book={book} />)

        await selectAction('Read')
        await clickButton('add')

        expect(addProgress).not.toHaveBeenCalled()
    })

    test('Track progress without explicit start page', async () => {
        const book = new BookBuilder().build()
        render(<BookDetails {...defaultProps} book={book} />)

        await selectAction('Read')
        await selectDate('2025-03-20')
        await enterEndPosition('100')
        await clickButton('add')

        expect(addProgress).toHaveBeenCalledExactlyOnceWith([
            {
                date: new Date(2025, 2, 20),
                bookNote: book.note,
                action: 'progress',
                start: null,
                end: position(100),
            },
        ])
    })

    test('Track progress with start and end page', async () => {
        const book = new BookBuilder().build()
        render(<BookDetails {...defaultProps} book={book} />)

        await selectAction('Read')
        await selectDate('2025-03-20')
        await enterStartPosition('10')
        await enterEndPosition('100')
        await clickButton('add')

        expect(addProgress).toHaveBeenCalledExactlyOnceWith([
            {
                date: new Date(2025, 2, 20),
                bookNote: book.note,
                action: 'progress',
                start: position(10),
                end: position(100),
            },
        ])
    })

    test('Track pages when tracking "finish and track remaining progress"', async () => {
        const book = new BookBuilder().with('pages', 200).build()
        render(<BookDetails {...defaultProps} book={book} />)

        await selectAction('Finish (and track remaining progress)')
        await selectDate('2025-03-20')
        await clickButton('add')

        expect(addProgress).toHaveBeenCalledExactlyOnceWith([
            {
                date: new Date(2025, 2, 20),
                bookNote: book.note,
                action: 'progress',
                start: null,
                end: position(200),
            },
            {
                date: new Date(2025, 2, 20),
                bookNote: book.note,
                action: 'finished',
            },
        ])
    })
})

test('Track pause', async () => {
    const book = new BookBuilder().build()
    render(<BookDetails {...defaultProps} book={book} />)

    await selectAction('Pause')
    await selectDate('2025-03-20')
    await clickButton('add')

    expect(addProgress).toHaveBeenCalledExactlyOnceWith([
        { date: new Date(2025, 2, 20), bookNote: book.note, action: 'paused' },
    ])
})

test.each([
    ['yyyy-MM-dd', '2025-03-05: 1-20 (20 pages)'],
    ['dd.MM.yyyy', '05.03.2025: 1-20 (20 pages)'],
])('Show reading journey dates in format %s', (dateFormat, expected) => {
    const book = new BookBuilder().withReadingProgress(new Date(2025, 2, 5), 1, 20).build()
    render(<BookDetails {...defaultProps} book={book} dateFormat={dateFormat} />)

    expect(screen.getByText(expected)).toBeInTheDocument()
})

describe('Series', () => {
    const volume = (position: number) =>
        new BookBuilder().with('title', `Volume ${position}`).with('series', { name: 'Series', position }).build()
    const books = [volume(1), volume(2), volume(3)]

    test('List all books and mark the current one', () => {
        render(<BookDetails {...defaultProps} book={books[1]} seriesBooks={books} />)

        const items = within(screen.getByRole('list', { name: 'Books in series' })).getAllByRole('listitem')
        expect(items.map((i) => i.textContent)).toEqual(['1Volume 1unread', '2Volume 2unread', '3Volume 3unread'])
        expect(items.map((i) => i.getAttribute('aria-current'))).toEqual([null, 'true', null])
    })

    test('Open another book of the series', async () => {
        render(<BookDetails {...defaultProps} book={books[1]} seriesBooks={books} />)

        await userEvent.click(screen.getByRole('link', { name: 'Volume 3' }))

        expect(openBook).toHaveBeenCalledExactlyOnceWith(books[2])
    })

    test('Hide list if there are no other books', () => {
        render(<BookDetails {...defaultProps} book={books[0]} seriesBooks={[books[0]]} />)

        expect(screen.queryByRole('list', { name: 'Books in series' })).toBeNull()
    })
})

function availableActions(): Array<string> {
    const select = screen.getByLabelText('Action') as HTMLSelectElement

    return Array.from(select.options).map((o) => o.label)
}

async function selectAction(action: string): Promise<void> {
    await userEvent.selectOptions(await screen.findByLabelText('Action'), screen.getByText(action))
}

async function selectDate(date: string): Promise<void> {
    fireEvent.change(await screen.findByLabelText('Date'), { target: { value: date } })
}

async function enterStartPosition(value: string): Promise<void> {
    await userEvent.type(await screen.findByLabelText('From'), value)
}

async function enterEndPosition(value: string): Promise<void> {
    await userEvent.type(await screen.findByLabelText('to'), value)
}

async function clickButton(name: string): Promise<void> {
    await userEvent.click(await screen.findByRole('button', { name }))
}
