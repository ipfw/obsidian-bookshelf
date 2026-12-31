import { PatternCollection } from '../pattern/pattern-collection'
import { BookNoteMatch } from './book-note-pattern'
import { Note } from '../../note/note'
import { emptyResult, NoteData, NoteProcessor } from '../note-processor'

export class BookNoteProcessor implements NoteProcessor {
    private readonly pathPrefix: string

    constructor(
        booksFolder: string,
        private readonly heading: string,
        private readonly patterns: PatternCollection<BookNoteMatch> | null,
    ) {
        const folder = booksFolder.replace(/^\/+|\/+$/g, '')

        this.pathPrefix = folder === '' ? '' : `${folder}/`
    }

    async data(note: Note): Promise<NoteData> {
        if (!note.path.startsWith(this.pathPrefix)) {
            return emptyResult()
        }

        const result = emptyResult()

        result.referencedBookNotes.add(note)

        if (this.patterns !== null) {
            for (const listItem of await note.listItems(this.heading)) {
                const matches = this.patterns.matches(listItem)
                if (matches === null) {
                    continue
                }

                result.readingJourney.push({ ...matches, bookNote: note })
            }
        }

        return result
    }
}
