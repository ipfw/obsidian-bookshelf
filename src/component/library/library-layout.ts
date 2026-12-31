export type ViewType = 'gallery' | 'table'

export type CoverSize = 'small' | 'medium' | 'large'

export type FilterDisplay = 'expanded' | 'collapsed'

export interface LibraryLayout {
    coverSize: CoverSize
    filters: FilterDisplay
    view: ViewType
    searchAutoFocus: boolean
}

export const coverWidths: Record<CoverSize, string> = {
    small: '120px',
    medium: '150px',
    large: '200px',
}
