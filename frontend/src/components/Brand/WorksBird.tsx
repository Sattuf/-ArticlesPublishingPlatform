// Ana sayfadaki kuş: kanadındaki her renkli tüy yayımlanmış bir eserdir, uzunluğu okuma süresini gösterir.
// Tüyler sırayla hafifçe dalgalanır (animasyonlar index.css içinde; "hareketi azalt" ayarında durur).
import type { CSSProperties } from 'react'

export type WorkKind = 'article' | 'book' | 'series'

export interface WingWork {
  key: string
  kind: WorkKind
  title: string
  minutes: number
}

const KIND_COLOR: Record<WorkKind, string> = { article: '#35566A', book: '#3F6B5E', series: '#6F95A6' }
const SELECTED = '#E3B55B'
const BODY = '#2F4B5C'
const BELLY = '#F4F1E6'
const SOFT = '#8FB0A3'

// Kanat, omuz noktasından yelpaze gibi açılır (derece; 180 = geriye, 270 = yukarı)
const SHOULDER = { x: 560, y: 500 }
const FAN_START = 184
const FAN_END = 280

const fanAngle = (i: number, n: number) => (n === 1 ? (FAN_START + FAN_END) / 2 : FAN_START + ((FAN_END - FAN_START) * i) / (n - 1))

/** (0,0) noktasından +x yönüne uzanan, ucu yuvarlak tüy. */
const featherPath = (length: number, width: number) =>
  `M0 0C${length * 0.3} ${-width * 0.9} ${length * 0.8} ${-width} ${length} ${-width * 0.1}C${length * 0.88} ${width * 0.75} ${length * 0.35} ${width * 0.7} 0 0Z`

const delay = (i: number): CSSProperties => ({ animationDelay: `${(-i * 0.22).toFixed(2)}s` })

function Plume({ angle, length, width, fill, order }: { angle: number; length: number; width: number; fill: string; order: number }) {
  return (
    <g transform={`rotate(${angle.toFixed(1)})`}>
      <path className="bird-feather" style={delay(order)} d={featherPath(length, width)} fill={fill} />
    </g>
  )
}

export default function WorksBird({
  works,
  selected,
  dimmed,
  onSelect,
  mirrored,
  label,
}: {
  works: WingWork[]
  selected: number
  dimmed: (index: number) => boolean
  onSelect: (i: number) => void
  mirrored: boolean
  label: string
}) {
  const n = works.length
  const longest = Math.max(1, ...works.map((w) => w.minutes))
  const width = Math.min(36, Math.max(13, 330 / Math.max(n, 1)))

  return (
    <svg
      viewBox="0 0 900 820"
      className="h-full w-full overflow-visible"
      role="img"
      aria-label={label}
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    >
      {/* Dal */}
      <path d="M250 742C420 716 640 752 880 712" fill="none" stroke="#7D8F82" strokeWidth="13" strokeLinecap="round" />
      <path d="M752 727C780 700 806 690 836 690C822 716 792 730 752 727Z" fill={SOFT} />
      <path d="M318 734C296 706 270 698 240 702C256 728 286 740 318 734Z" fill={SOFT} />

      {/* Kuyruk */}
      <g transform="translate(372 610)">
        {[146, 156, 166].map((angle, i) => (
          <Plume key={angle} angle={angle} length={270 - i * 22} width={24} fill={i === 1 ? '#46687A' : BODY} order={i * 3} />
        ))}
      </g>

      {/* Ayaklar */}
      <path d="M520 668L512 732M578 662L584 734" stroke="#B98A4A" strokeWidth="9" strokeLinecap="round" />

      {/* Kanadın arka tüyleri: az eser varken de kanat dolu görünür */}
      <g transform={`translate(${SHOULDER.x} ${SHOULDER.y})`}>
        {Array.from({ length: 13 }, (_, i) => (
          <Plume key={i} angle={fanAngle(i, 13)} length={300 + 60 * Math.sin((i / 12) * Math.PI)} width={26} fill="#A9C4B8" order={i} />
        ))}
      </g>

      {/* Gövde, karın ve baş */}
      <g className="bird-body">
        <path d="M758 372C772 470 730 606 612 658C520 696 410 672 340 606C440 590 520 520 578 420C590 330 640 282 690 284C732 288 754 326 758 372Z" fill={BODY} />
        <path d="M752 420C756 510 706 606 604 648C566 662 524 664 490 654C600 610 676 530 700 430C718 418 738 416 752 420Z" fill={BELLY} />
        <path d="M738 332L824 362L742 392Z" fill="#D9A24B" />
        <circle cx="712" cy="346" r="14" fill={BELLY} />
        <circle className="bird-eye" cx="715" cy="346" r="8" fill="#14213C" />
      </g>

      {/* Eser tüyleri */}
      <g transform={`translate(${SHOULDER.x} ${SHOULDER.y})`}>
        {works.map((w, i) => {
          const isSelected = i === selected
          const length = 230 + 200 * Math.sqrt(w.minutes / longest)
          return (
            <g key={w.key} transform={`rotate(${fanAngle(i, n).toFixed(1)})`}>
              <g className="bird-feather" style={delay(i * (13 / n))}>
                <g
                  onClick={() => onSelect(i)}
                  opacity={dimmed(i) && !isSelected ? 0.2 : 1}
                  className={`bird-work cursor-pointer ${isSelected ? 'is-selected' : ''}`}
                >
                  <title>{w.title}</title>
                  <path d={featherPath(length, width)} fill={isSelected ? SELECTED : KIND_COLOR[w.kind]} className="transition-[fill] duration-300" />
                  <path d={`M60 0L${length * 0.9} ${-width * 0.08}`} stroke={BELLY} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
                </g>
              </g>
            </g>
          )
        })}
        {/* Omuzu örten kısa tüyler */}
        {Array.from({ length: 6 }, (_, i) => (
          <Plume key={i} angle={176 + i * 20} length={128} width={32} fill={i % 2 ? '#46687A' : BODY} order={i * 2} />
        ))}
        <circle r="34" fill={BODY} />
      </g>
    </svg>
  )
}
