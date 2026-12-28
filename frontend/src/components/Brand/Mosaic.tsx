// "Fesifisa" (mozaik) dokusu: tüy işaretinden kırpılmış parçalar, renk karolarına yerleştirilir.
// Aynı başlık her zaman aynı mozaiği üretir; böylece her kitabın tanınır bir kapağı olur.
import { QUILL_PATH } from './Quill'

const INK = '#14213C'
const PEACH = '#E8A481'
const RUST = '#A4532F'
const CREAM = '#F9E4D8'
const DUSK = '#2B3F6B'
const SAND = '#EDB899'

/** Zemin ve tüy rengi çiftleri (tasarımdaki karolar). */
const PAIRS: [string, string][] = [
  [INK, PEACH],
  [PEACH, INK],
  [RUST, INK],
  [CREAM, RUST],
  [DUSK, PEACH],
  [INK, CREAM],
  [SAND, INK],
  [CREAM, INK],
  [PEACH, RUST],
  [INK, RUST],
]

/** Tüyün farklı bölgelerine bakan kırpma pencereleri: [x, y, boyut, dönüş]. */
const CROPS: [number, number, number, number][] = [
  [425, -10, 300, 90],
  [110, 470, 330, 0],
  [150, 520, 420, 0],
  [330, 130, 260, 90],
  [380, 0, 360, 180],
  [0, 380, 420, 270],
  [260, 300, 380, 0],
  [60, 560, 380, 90],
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

interface Tile {
  bg: string
  fg: string
  crop: [number, number, number, number]
}

function mosaicTiles(seed: string, count: number): Tile[] {
  const r = rng(seed)
  const tiles: Tile[] = []
  for (let i = 0; i < count; i++) {
    let pair = PAIRS[Math.floor(r() * PAIRS.length)]
    // Yan yana iki karo aynı zemin rengini almasın
    if (i > 0 && tiles[i - 1].bg === pair[0]) pair = PAIRS[(PAIRS.indexOf(pair) + 3) % PAIRS.length]
    tiles.push({ bg: pair[0], fg: pair[1], crop: CROPS[Math.floor(r() * CROPS.length)] })
  }
  return tiles
}

/** Tek bir mozaik karosu: kare SVG. */
export function MosaicTile({ tile, className = '' }: { tile: Tile; className?: string }) {
  const [x, y, size, rot] = tile.crop
  const cx = x + size / 2
  const cy = y + size / 2
  return (
    <svg viewBox={`${x} ${y} ${size} ${size}`} preserveAspectRatio="xMidYMid slice" className={`block h-full w-full ${className}`} aria-hidden="true">
      <rect x={x} y={y} width={size} height={size} fill={tile.bg} />
      <path d={QUILL_PATH} fill={tile.fg} transform={`rotate(${rot} ${cx} ${cy})`} />
    </svg>
  )
}

/** Izgara hâlinde mozaik: `cols` x `rows` karo. */
export function Mosaic({ seed, cols, rows, className = '' }: { seed: string; cols: number; rows: number; className?: string }) {
  const tiles = mosaicTiles(seed, cols * rows)
  return (
    <div className={`grid ${className}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-hidden="true">
      {tiles.map((tile, i) => (
        <div key={i} className="aspect-square">
          <MosaicTile tile={tile} />
        </div>
      ))}
    </div>
  )
}
