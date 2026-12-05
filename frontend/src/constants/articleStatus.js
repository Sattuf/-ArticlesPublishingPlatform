// Makale durumları: sunucudaki ArticleStatus enum değerleriyle birebir aynı olmalıdır.
// Görünen adlar çeviri dosyalarındadır (status.<değer>).
export const ArticleStatus = {
  Draft: 0,
  UnderReview: 1,
  Published: 2,
  Archived: 3,
}

// Makale görünürlüğü: sunucudaki ArticleVisibility enum değerleriyle aynı olmalıdır
export const ArticleVisibility = {
  Public: 0,
  Private: 1,
}

// Her durum için rozet renkleri (Tailwind sınıfları)
export const ArticleStatusColors = {
  0: 'bg-gray-100 text-gray-700',
  1: 'bg-yellow-100 text-yellow-700',
  2: 'bg-green-100 text-green-700',
  3: 'bg-red-100 text-red-700',
}
