import api from './api'
import type { BookDetail, BookInput, BookListItem, Chapter, ChapterInput, ChapterListItem, Paged } from '../types/models'

/** Client for api/books. */
const bookService = {
  list: async (params: { page?: number; pageSize?: number; search?: string; categoryId?: number } = {}) =>
    (await api.get<Paged<BookListItem>>('/books', { params })).data,

  mine: async () => (await api.get<BookListItem[]>('/books/mine')).data,

  get: async (idOrSlug: string | number) => (await api.get<BookDetail>(`/books/${idOrSlug}`)).data,

  create: async (input: BookInput) => (await api.post<BookDetail>('/books', input)).data,

  update: async (id: number, input: BookInput) => (await api.put<BookDetail>(`/books/${id}`, input)).data,

  remove: async (id: number) => {
    await api.delete(`/books/${id}`)
  },

  getChapter: async (bookId: number, chapterId: number) =>
    (await api.get<Chapter>(`/books/${bookId}/chapters/${chapterId}`)).data,

  createChapter: async (bookId: number, input: ChapterInput) =>
    (await api.post<Chapter>(`/books/${bookId}/chapters`, input)).data,

  updateChapter: async (bookId: number, chapterId: number, input: ChapterInput) =>
    (await api.put<Chapter>(`/books/${bookId}/chapters/${chapterId}`, input)).data,

  removeChapter: async (bookId: number, chapterId: number) => {
    await api.delete(`/books/${bookId}/chapters/${chapterId}`)
  },

  reorderChapters: async (bookId: number, chapterIds: number[]) =>
    (await api.put<ChapterListItem[]>(`/books/${bookId}/chapters/order`, { chapterIds })).data,
}

export default bookService
