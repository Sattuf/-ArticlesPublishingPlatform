// Kitap kapağı: yüklenmiş görsel varsa o, yoksa başlıktan üretilen sade manzara.
import { CoverScene } from '../../components/Brand/Hills'

export default function BookCover({
  title,
  author,
  url,
  className = '',
}: {
  title: string
  author?: string
  url?: string | null
  className?: string
}) {
  if (url) {
    return <img src={url} alt={title} className={`h-full w-full object-cover ${className}`} />
  }
  return (
    <div className={`flex h-full w-full flex-col bg-ink [container-type:inline-size] ${className}`}>
      <CoverScene seed={title} className="aspect-[3/2] shrink-0" />
      <div className="flex flex-1 flex-col justify-between gap-2 p-[8%] text-start">
        <span dir="auto" className="line-clamp-4 font-display text-[clamp(0.5rem,9cqw,1.4rem)] font-semibold leading-snug text-cream">
          {title}
        </span>
        {author && <span className="truncate text-[clamp(0.4rem,5cqw,0.72rem)] font-medium uppercase tracking-[0.14em] text-sage">{author}</span>}
      </div>
    </div>
  )
}
