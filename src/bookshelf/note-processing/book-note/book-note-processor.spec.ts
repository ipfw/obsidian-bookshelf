import { describe, expect, test } from 'vitest'
import { BookNoteProcessor } from './book-note-processor'
import { Note } from '../../note/note'

async function isBook(booksFolder: string, path: string): Promise<boolean> {
    const note = { path } as Note
    const result = await new BookNoteProcessor(booksFolder, 'Reading', null).data(note)

    return result.referencedBookNotes.has(note)
}

describe('Books folder', () => {
    test.each(['References/Books', 'References/Books/', '/References/Books/'])(
        '"%s" includes its notes, but not folders with a similar name',
        async (folder) => {
            expect(await isBook(folder, 'References/Books/Refactoring.md')).toBe(true)
            expect(await isBook(folder, 'References/Books/IT/Refactoring.md')).toBe(true)
            expect(await isBook(folder, 'References/BooksSeries/Refactoring.md')).toBe(false)
            expect(await isBook(folder, 'References/Books.md')).toBe(false)
            expect(await isBook(folder, 'Archive/References/Books/Refactoring.md')).toBe(false)
        },
    )

    test.each(['', '/'])('"%s" includes the whole vault', async (folder) => {
        expect(await isBook(folder, 'Refactoring.md')).toBe(true)
        expect(await isBook(folder, 'Any/Refactoring.md')).toBe(true)
    })
})
