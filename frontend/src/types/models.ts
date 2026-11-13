export type UserRole = 'Reader' | 'Author' | 'Admin'

export interface CurrentUser {
  userId: string
  email: string
  displayName: string
  role: UserRole
  profilePictureUrl?: string | null
  bio?: string | null
}

export interface AuthorInfo {
  id: string
  displayName: string
  profilePictureUrl?: string | null
  bio?: string | null
}

export interface CategoryInfo {
  id: number
  name: string
  slug: string
}

/** Matches BookStatus on the server. */
export enum BookStatus {
  Draft = 0,
  Published = 1,
  Archived = 2,
}

export interface BookListItem {
  id: number
  title: string
  subtitle?: string | null
  slug: string
  description?: string | null
  coverImageUrl?: string | null
  language: string
  status: BookStatus
  publishedAt?: string | null
  updatedAt: string
  chapterCount: number
  wordCount: number
  viewCount: number
  author: AuthorInfo
  category?: CategoryInfo | null
}

export interface ChapterListItem {
  id: number
  title: string
  order: number
  wordCount: number
  updatedAt: string
}

export interface BookDetail extends BookListItem {
  isbn?: string | null
  publisher?: string | null
  publicationYear?: number | null
  createdAt: string
  canEdit: boolean
  chapters: ChapterListItem[]
}

export interface Chapter {
  id: number
  bookId: number
  bookTitle: string
  bookSlug: string
  title: string
  content: string
  order: number
  wordCount: number
  readingMinutes: number
  updatedAt: string
  canEdit: boolean
  previous?: ChapterListItem | null
  next?: ChapterListItem | null
  author: AuthorInfo
}

export interface BookInput {
  title: string
  subtitle?: string
  description?: string
  coverImageUrl?: string
  isbn?: string
  publisher?: string
  publicationYear?: number | null
  language: string
  categoryId?: number | null
  status: BookStatus
}

export interface ChapterInput {
  title: string
  content: string
  order?: number
}

export interface Paged<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}
