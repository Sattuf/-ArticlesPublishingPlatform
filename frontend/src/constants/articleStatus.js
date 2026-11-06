// Article Status Enum matching backend
export const ArticleStatus = {
  Draft: 0,
  UnderReview: 1,
  Published: 2,
  Archived: 3,
}

// Must match the backend ArticleVisibility enum
export const ArticleVisibility = {
  Public: 0,
  Private: 1,
}

export const ArticleStatusLabels = {
  0: 'Taslak',
  1: 'İncelemede',
  2: 'Yayımlandı',
  3: 'Arşivlendi',
}

export const ArticleStatusColors = {
  0: 'bg-gray-100 text-gray-700',
  1: 'bg-yellow-100 text-yellow-700',
  2: 'bg-green-100 text-green-700',
  3: 'bg-red-100 text-red-700',
}
