import { useLayoutEffect, useRef } from 'react'
import { Book } from '../../bookshelf/book/book'
import styles from './series-books.module.scss'

interface Props {
    current: Book
    books: Array<Book>
    openBook: (book: Book) => void
}

export function SeriesBooks({ current, books, openBook }: Props) {
    const listRef = useRef<HTMLUListElement>(null)
    const currentRef = useRef<HTMLLIElement>(null)

    useLayoutEffect(() => {
        const list = listRef.current
        const item = currentRef.current

        if (list && item) {
            list.scrollTop = item.offsetTop - (list.clientHeight - item.clientHeight) / 2
        }
    }, [current])

    return (
        <ul ref={listRef} className={styles.seriesBooks} aria-label="Books in series">
            {books.map((book) => {
                const isCurrent = book.note === current.note

                return (
                    <li key={book.note.path} ref={isCurrent ? currentRef : null} aria-current={isCurrent || undefined}>
                        <span className={styles.position}>{book.metadata.series?.position}</span>
                        <span className={styles.title}>
                            {isCurrent ? (
                                book.metadata.title
                            ) : (
                                <a
                                    href="#"
                                    onClick={(event) => {
                                        event.preventDefault()
                                        openBook(book)
                                    }}
                                >
                                    {book.metadata.title}
                                </a>
                            )}
                        </span>
                        <span className={styles.status}>{book.status}</span>
                    </li>
                )
            })}
        </ul>
    )
}
