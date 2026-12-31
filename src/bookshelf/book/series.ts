import { Book } from './book'
import { Books } from './books'

function seriesKey(book: Book): string | undefined {
    const name = book.metadata.series?.name

    return typeof name === 'object' ? name.target : name
}

export function booksInSameSeries(book: Book, books: Books): Array<Book> {
    const key = seriesKey(book)
    if (!key) {
        return []
    }

    const position = (b: Book) => b.metadata.series?.position ?? Number.MAX_VALUE

    return Array.from(
        books
            .filter((b) => seriesKey(b) === key)
            .sort((a, b) => position(a) - position(b) || a.metadata.title.localeCompare(b.metadata.title)),
    )
}
