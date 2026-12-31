import { DateTime } from 'luxon'
import { Book, BookMetadata, ReadingStatus } from './book/book'
import { Note } from './note/note'
import { ReadingJourney } from './reading-journey/reading-journey'
import { ReadingJourneyLog, ReadingJourneyProgressItem } from './reading-journey/reading-journey-log'
import { BookMetadataFactory } from './book/book-metadata-factory'
import { NoteProcessor, ReadingJourneyMatch } from './note-processing/note-processor'
import { ReadingJourneyWriter } from './note-processing/reading-journey-writer'
import { Statistics } from './reading-journey/statistics/statistics'
import { Bookshelf } from './bookshelf'
import { Subscribers } from './subscriber/subscribers'
import { Books } from './book/books'
import { DateRange } from './shared/date-range'
import { Position } from './reading-journey/position/position'

type SyncedAction = Exclude<ReadingJourneyMatch['action'], 'progress'>

const vaultStatusByAction: Record<SyncedAction, string> = {
    started: '[[читаю]]',
    finished: '[[прочитано]]',
    abandoned: '[[брошено]]',
    paused: '[[отложено]]',
}

const readingStatusByVaultStatus = new Map<string, ReadingStatus>([
    ['читаю', 'reading'],
    ['в процессе', 'reading'],
    ['прочитано', 'finished'],
    ['брошено', 'abandoned'],
    ['отложено', 'paused'],
])

class BookshelfBook implements Book {
    constructor(
        public readonly note: Note,
        public readonly metadata: BookMetadata,
        private readonly bookshelf: Bookshelf,
    ) {}

    get readingJourney(): ReadingJourney {
        return this.bookshelf.readingJourney().filter((rp) => rp.book === this)
    }

    get lastPosition(): Position | null {
        return (
            (this.readingJourney.filter((i) => i.action === 'progress').lastItem() as ReadingJourneyProgressItem | null)
                ?.end || null
        )
    }

    get status(): ReadingStatus {
        const vaultStatus = this.metadata.vaultStatus?.toLowerCase()

        return readingStatusByVaultStatus.get(vaultStatus || '') || this.readingJourneyStatus()
    }

    private readingJourneyStatus(): ReadingStatus {
        switch (this.readingJourney.lastItem()?.action) {
            case 'started':
                return 'reading'
            case 'finished':
                return 'finished'
            case 'abandoned':
                return 'abandoned'
            case 'paused':
                return 'paused'
            case 'progress':
                return 'reading'
            default:
                return 'unread'
        }
    }
}

export class BookshelfImpl implements Bookshelf {
    private bookNotes = new WeakMap<Note, Book>()
    private books: Array<Book> = []
    private readingJourneyLog = new ReadingJourneyLog()

    constructor(
        private readonly bookMetadataFactory: BookMetadataFactory,
        private readonly noteProcessor: NoteProcessor,
        private readonly readingJourneyWriter: ReadingJourneyWriter,
        private readonly subscribers: Subscribers,
    ) {}

    public async process(note: Note): Promise<void> {
        const result = await this.noteProcessor.data(note)

        for (const bookNote of result.referencedBookNotes) {
            this.add(bookNote)
        }

        this.readingJourneyLog.removeBySource(note)
        for (const item of result.readingJourney) {
            this.readingJourneyLog.add({ ...item, book: this.book(item.bookNote), source: note })
        }

        if (this.has(note) && !result.referencedBookNotes.has(note)) {
            this.remove(note)
        }

        this.notifySubscribers()
    }

    public remove(note: Note): void {
        const book = this.bookNotes.get(note)
        if (book === undefined) {
            return
        }

        this.books.splice(this.books.indexOf(book), 1)
        this.readingJourneyLog.removeByBook(book)
        this.bookNotes.delete(note)

        this.notifySubscribers()
    }

    public has(note: Note): boolean {
        return this.bookNotes.has(note)
    }

    private add(note: Note): void {
        if (this.has(note)) {
            return
        }

        this.books.push(this.book(note))
    }

    public book(note: Note): Book {
        if (!this.has(note)) {
            this.bookNotes.set(note, new BookshelfBook(note, this.bookMetadataFactory.create(note), this))
        }

        return this.bookNotes.get(note)!
    }

    public all(): Books {
        return new Books(this.books)
    }

    public readingJourney(): ReadingJourney {
        return this.readingJourneyLog.readingJourney()
    }

    statistics(dateRange?: DateRange): Statistics {
        return dateRange === undefined
            ? this.readingJourney().statistics()
            : this.readingJourney()
                  .filter((i) => dateRange.contains(i.date))
                  .statistics()
    }

    public async addToReadingJourney(items: Array<ReadingJourneyMatch>): Promise<void> {
        for (const [index, item] of items.entries()) {
            const resumed = index === items.length - 1 && this.resumesReading(item)
            const source = await this.readingJourneyWriter.add(item)

            if (item.action !== 'progress') {
                await item.bookNote.metadata.set('status', vaultStatusByAction[item.action])
                await item.bookNote.metadata.set('last', DateTime.fromJSDate(item.date).toFormat('yyyy-MM-dd'))
            } else if (resumed) {
                await item.bookNote.metadata.set('status', vaultStatusByAction.started)
            }

            await this.process(source)
            if (source !== item.bookNote && (item.action !== 'progress' || resumed)) {
                await this.process(item.bookNote)
            }
        }
    }

    /**
     * Without this, a paused or abandoned book would keep its status although reading continued, because the status
     * property takes precedence over the reading journey.
     */
    private resumesReading(item: ReadingJourneyMatch): boolean {
        if (item.action !== 'progress' || !this.has(item.bookNote)) {
            return false
        }

        const book = this.book(item.bookNote)
        if (book.metadata.vaultStatus === undefined || !['paused', 'abandoned'].includes(book.status)) {
            return false
        }

        const lastItem = book.readingJourney.lastItem()

        return lastItem === null || lastItem.date.getTime() <= item.date.getTime()
    }

    public subscribe(subscriber: () => void): () => void {
        return this.subscribers.add(subscriber)
    }

    private notifySubscribers(): void {
        this.subscribers.notify()
    }
}
