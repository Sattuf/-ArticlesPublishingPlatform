import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <div className="py-20 text-center grid gap-4 justify-items-center">
      <h1 className="font-display text-8xl leading-none text-cobalt">404</h1>
      <p className="text-xl text-ink-soft">Bu sayfa bulunamadı. Bağlantısı değişmiş olabilir.</p>
      <Link to="/" className="rounded-lg bg-cobalt px-6 py-2.5 font-semibold text-white">Ana sayfaya dön</Link>
    </div>
  )
}

export default NotFoundPage
