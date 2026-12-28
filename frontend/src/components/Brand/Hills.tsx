// Sakin tepe çizimleri: okuyucunun dikkatini dağıtmayan, birbirine yakın tonlarda yumuşak dalgalar.
// Aynı başlık her zaman aynı kapak manzarasını üretir; böylece her kitabın tanınır bir kapağı olur.

const BACK = 'M0 78C180 30 330 34 520 66S900 104 1100 62S1360 34 1440 52V120H0Z'
const FRONT = 'M0 98C220 58 420 72 640 94S1060 116 1240 88S1400 78 1440 84V120H0Z'

const TONES = {
  /** Açık sayfadan koyu alt bilgiye yumuşak geçiş */
  toInk: ['#CBDCD1', '#14213C'],
  /** Koyu zeminde belli belirsiz tepeler */
  onInk: ['#1A2946', '#203152'],
}

/** Yatay tepe şeridi; yüksekliği `className` belirler. */
export function Hills({ tone, className = '' }: { tone: keyof typeof TONES; className?: string }) {
  const [back, front] = TONES[tone]
  return (
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className={`block w-full ${className}`} aria-hidden="true">
      <path d={BACK} fill={back} />
      <path d={FRONT} fill={front} />
    </svg>
  )
}

/** Gökyüzü, güneş, arka tepe, ön tepe */
const PALETTES = [
  ['#DDE8E0', '#F4F1E6', '#A9C4B8', '#6F9A8A'],
  ['#DCE6EA', '#F4F1E6', '#A7C0CB', '#6F95A6'],
  ['#EFEADB', '#E9CF95', '#B9CDBF', '#7FA294'],
  ['#D5E0E3', '#F0DDAE', '#8FAAB5', '#4F7183'],
  ['#E4ECE3', '#EBD6A4', '#9DB9A6', '#54806F'],
]

/** Basit, deterministik sözde rastgele sayı üreticisi (mulberry32). */
function rng(seedText: string) {
  let seed = [...seedText].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 2166136261)
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let t = seed
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Kitap kapağının üst bölümü: başlıktan üretilen sade manzara. */
export function CoverScene({ seed, className = '' }: { seed: string; className?: string }) {
  const random = rng(seed)
  const between = (min: number, max: number) => Math.round(min + random() * (max - min))
  const [sky, sun, back, front] = PALETTES[Math.floor(random() * PALETTES.length)]
  const hill = (min: number, max: number) =>
    `M0 ${between(min, max)}C80 ${between(min - 30, max)} 200 ${between(min, max + 20)} 300 ${between(min, max)}V200H0Z`

  return (
    <svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMax slice" className={`block w-full ${className}`} aria-hidden="true">
      <rect width="300" height="200" fill={sky} />
      <circle cx={between(70, 230)} cy={between(52, 78)} r={between(20, 28)} fill={sun} />
      <path d={hill(105, 135)} fill={back} />
      <path d={hill(145, 170)} fill={front} />
    </svg>
  )
}
