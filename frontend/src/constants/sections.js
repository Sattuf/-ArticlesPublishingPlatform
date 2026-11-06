// Each site section owns one colour, so readers can browse by eye.
const PALETTE = [
  { bg: 'var(--cobalt)', fg: 'var(--on-dark)', pop: 'var(--sun)' },
  { bg: 'var(--sun)', fg: 'var(--night)', pop: 'var(--rose)' },
  { bg: 'var(--mint)', fg: 'var(--night)', pop: 'var(--on-dark)' },
  { bg: 'var(--rose)', fg: 'var(--night)', pop: 'var(--sun)' },
]

const NO_SECTION = { bg: 'var(--night)', fg: 'var(--on-dark)', pop: 'var(--cobalt)' }

export function sectionTheme(category) {
  if (!category) return NO_SECTION
  return PALETTE[(category.id - 1 + PALETTE.length) % PALETTE.length]
}

export function formatReadingTime(minutes) {
  return `${Math.max(1, minutes || 1)} dk okuma`
}

export function formatDate(article) {
  return new Date(article.publishedAt || article.createdAt).toLocaleDateString('tr-TR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
