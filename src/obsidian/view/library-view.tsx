import { ItemView, Platform, ViewStateResult, WorkspaceLeaf } from 'obsidian'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { Bookshelf } from '../../bookshelf/bookshelf'
import { bookSortOptions } from '../../component/library/book-sort-options'
import { initialSettings, Library, Settings } from '../../component/library/library'
import BookshelfPlugin from '../bookshelf-plugin'
import { useSyncedData } from '../../component/hooks/use-synced-data'
import { ExpressionFactory } from '../../bookshelf/book/search/expression-factory'
import { parser } from '../../bookshelf/book/search/parser'
import { BookClickCallback } from '../../component/types'
import { LibraryLayout } from '../../component/library/library-layout'

export const VIEW_TYPE_LIBRARY = 'library'

export class LibraryView extends ItemView {
    public override icon = 'library-big'

    private root: Root

    private settings: Settings = initialSettings

    constructor(
        leaf: WorkspaceLeaf,
        private bookshelfPlugin: BookshelfPlugin,
        private bookshelf: Bookshelf,
    ) {
        super(leaf)

        this.root = createRoot(this.contentEl)
        this.settings = { ...initialSettings, view: this.defaultView() }
    }

    public refresh(): void {
        this.render()
    }

    private layout(): LibraryLayout | undefined {
        return Platform.isTablet ? { ...this.bookshelfPlugin.settings.tablet } : undefined
    }

    private defaultView(): Settings['view'] {
        return this.layout()?.view || initialSettings.view
    }

    public getViewType(): string {
        return VIEW_TYPE_LIBRARY
    }

    public getDisplayText(): string {
        return 'Bookshelf library'
    }

    public override async setState(state: Partial<Settings>, result: ViewStateResult): Promise<void> {
        this.settings = {
            search: state.search || initialSettings.search,
            list: state.list || initialSettings.list,
            vaultStatus: typeof state.vaultStatus === 'string' ? state.vaultStatus : initialSettings.vaultStatus,
            grouping: state.grouping || initialSettings.grouping,
            sort: state.sort || initialSettings.sort,
            view: state.view || this.defaultView(),
        }

        this.render()

        return super.setState(state, result)
    }

    public override getState(): Record<string, unknown> {
        return { ...this.settings }
    }

    protected override async onOpen(): Promise<void> {
        this.render()
    }

    private render(): void {
        this.root.render(
            <StrictMode>
                <SyncedLibrary
                    initialSettings={this.settings}
                    settingsChanged={(settings) => {
                        this.settings = settings
                        this.app.workspace.requestSaveLayout()
                    }}
                    bookshelf={this.bookshelf}
                    layout={this.layout()}
                    onBookClick={this.bookshelfPlugin.handleBookClick.bind(this.bookshelfPlugin)}
                />
            </StrictMode>,
        )
    }
}

function SyncedLibrary({
    initialSettings,
    settingsChanged,
    bookshelf,
    layout,
    onBookClick,
}: {
    initialSettings: Settings
    settingsChanged: (settings: Settings) => void
    bookshelf: Bookshelf
    layout?: LibraryLayout
    onBookClick: BookClickCallback
}) {
    const [settings, setSettings] = useState<Settings>(initialSettings)
    const books = useSyncedData(bookshelf, (b) => b.all())

    useEffect(() => setSettings(initialSettings), [initialSettings])

    return (
        <Library
            settings={settings}
            settingsChanged={(settings) => {
                setSettings(settings)
                settingsChanged(settings)
            }}
            books={books}
            layout={layout}
            sortOptions={bookSortOptions}
            onBookClick={onBookClick}
            expressionFactory={new ExpressionFactory(parser())}
        />
    )
}
