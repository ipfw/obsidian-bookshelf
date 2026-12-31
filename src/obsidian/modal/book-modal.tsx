import { App, Modal } from 'obsidian'
import { Book } from '../../bookshelf/book/book'
import { createRoot } from 'react-dom/client'
import { StrictMode } from 'react'
import { BookDetails } from '../../component/book-details/book-details'
import { Bookshelf } from '../../bookshelf/bookshelf'
import { useSyncedData } from '../../component/hooks/use-synced-data'
import BookshelfPlugin from '../bookshelf-plugin'
import { Link } from '../../bookshelf/book/link'
import { booksInSameSeries } from '../../bookshelf/book/series'

export class BookModal extends Modal {
    constructor(
        app: App,
        private bookshelfPlugin: BookshelfPlugin,
        private readonly bookshelf: Bookshelf,
        private readonly book: Book,
    ) {
        super(app)

        this.setTitle('Book details')

        createRoot(this.contentEl).render(
            <StrictMode>
                <SyncedBookDetails
                    bookshelf={this.bookshelf}
                    book={this.book}
                    dateFormat={this.bookshelfPlugin.settings.bookNote.dateFormat}
                    openBook={(book: Book) => {
                        this.close()
                        this.bookshelfPlugin.openBookModal(book)
                    }}
                    openLink={(book: Book | Link) => {
                        this.close()
                        this.bookshelfPlugin.openLink(book)
                    }}
                />
            </StrictMode>,
        )
    }
}

function SyncedBookDetails({
    bookshelf,
    book,
    openLink,
    dateFormat,
    openBook,
}: {
    bookshelf: Bookshelf
    book: Book
    openLink: (book: Book | Link) => void
    dateFormat: string
    openBook: (book: Book) => void
}) {
    const books = useSyncedData(bookshelf, (b) => b.all())

    return (
        <BookDetails
            book={book}
            openLink={openLink}
            dateFormat={dateFormat}
            seriesBooks={booksInSameSeries(book, books)}
            openBook={openBook}
            addProgress={(items) => {
                bookshelf
                    .addToReadingJourney(items)
                    .catch((reason) => console.error(`Error adding items to reading journey: ${reason}`))
            }}
        />
    )
}
