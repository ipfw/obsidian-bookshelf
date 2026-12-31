import { describe, expect, test } from 'vitest'
import { BookBuilder } from '../../support/book-builder'
import { SeriesInfo } from './book'
import { Books } from './books'
import { Link } from './link'
import { booksInSameSeries } from './series'

const book = (title: string, series?: SeriesInfo) =>
    new BookBuilder().with('title', title).with('series', series).build()
const link = (target: string, displayText: string) => new Link('internal', target, displayText, `[[${target}]]`)
const titles = (current: ReturnType<typeof book>, books: Array<ReturnType<typeof book>>) =>
    booksInSameSeries(current, new Books(books)).map((b) => b.metadata.title)

describe('Books in same series', () => {
    test('sorted by position, then title, books without position last', () => {
        const current = book('Second', { name: 'A', position: 2 })
        const books = [
            book('Z without position', { name: 'A' }),
            book('Tenth', { name: 'A', position: 10 }),
            current,
            book('B without position', { name: 'A' }),
            book('Other series', { name: 'B', position: 1 }),
            book('No series'),
            book('Prequel', { name: 'A', position: 0 }),
        ]

        expect(titles(current, books)).toEqual([
            'Prequel',
            'Second',
            'Tenth',
            'B without position',
            'Z without position',
        ])
    })

    test('links are compared by target', () => {
        const current = book('One', { name: link('Series/A', 'A'), position: 1 })
        const books = [
            current,
            book('Two', { name: link('Series/A', 'Alias'), position: 2 }),
            book('Same name, other target', { name: link('Other/A', 'A'), position: 3 }),
        ]

        expect(titles(current, books)).toEqual(['One', 'Two'])
    })

    test.each([undefined, { name: '' }])('empty without series: %s', (series) => {
        const current = book('One', series)

        expect(titles(current, [current, book('Two', series)])).toEqual([])
    })
})
