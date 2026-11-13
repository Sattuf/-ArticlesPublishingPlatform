import { BookOpen } from 'lucide-react'

const PALETTE = ['from-indigo-600 to-sky-500', 'from-emerald-600 to-teal-400', 'from-rose-600 to-orange-400', 'from-violet-600 to-fuchsia-400', 'from-amber-600 to-yellow-400']

/** Cover image, or a generated gradient cover with the title. */
export default function BookCover({ title, url, className = '' }: { title: string; url?: string | null; className?: string }) {
  if (url) {
    return <img src={url} alt={title} className={`h-full w-full object-cover ${className}`} />
  }
  const color = PALETTE[[...title].reduce((sum, c) => sum + c.charCodeAt(0), 0) % PALETTE.length]
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br p-4 text-center text-white ${color} ${className}`}>
      <BookOpen className="h-8 w-8 opacity-80" />
      <span className="line-clamp-3 font-bold leading-snug">{title}</span>
    </div>
  )
}
