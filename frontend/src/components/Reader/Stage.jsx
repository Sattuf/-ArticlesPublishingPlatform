import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { formatReadingTime, sectionTheme } from '../../constants/sections'

const SCENE_COUNT = 3
const WIPE_MS = 720
const SCENE_MS = 3800

// Prefer featured articles, and one article per section so the colours change.
function pickScenes(articles) {
  const ranked = [...articles].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
  const seen = new Set()
  const varied = ranked.filter((article) => {
    const key = article.category?.id ?? `none-${article.id}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const rest = ranked.filter((article) => !varied.includes(article))
  return [...varied, ...rest].slice(0, SCENE_COUNT)
}

// Two scenes can share a section, and their buttons must stay distinct.
function sceneLabel(scene, scenes) {
  const name = scene.category?.name
  const isUnique = name && scenes.filter((other) => other.category?.name === name).length === 1
  return isUnique ? name : scene.title.split(' ').slice(0, 3).join(' ')
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function Headline({ text }) {
  return (
    <h1 className="stage-title" aria-label={text}>
      {text.split(' ').map((word, index) => (
        <span key={index}>
          <span className="stage-word" aria-hidden="true" style={{ '--delay': `${index * 0.11}s` }}>
            <span>{word}</span>
          </span>{' '}
        </span>
      ))}
    </h1>
  )
}

function Stage({ articles }) {
  const calm = useSelector((state) => state.ui.calm)
  const scenes = useMemo(() => pickScenes(articles), [articles])
  const [index, setIndex] = useState(0)
  const [wipe, setWipe] = useState(null)
  const [run, setRun] = useState(0)
  const [touring, setTouring] = useState(true)
  const stageRef = useRef(null)
  const wipeTimer = useRef(null)

  const still = calm || prefersReducedMotion()

  const goTo = useCallback((next, x, y) => {
    if (still) {
      setIndex(next)
      return
    }

    window.clearTimeout(wipeTimer.current)
    setWipe({ id: Date.now(), bg: sectionTheme(scenes[next].category).bg, x, y })
    wipeTimer.current = window.setTimeout(() => {
      setIndex(next)
      setRun((value) => value + 1)
      setWipe(null)
    }, WIPE_MS)
  }, [still, scenes])

  // One short showreel on arrival, then the stage rests on the first story.
  useEffect(() => {
    if (still || !touring || scenes.length < 2) return undefined

    const steps = [...scenes.keys()].slice(1).concat(0)
    const timers = steps.map((scene, step) =>
      window.setTimeout(() => {
        const box = stageRef.current?.getBoundingClientRect()
        goTo(scene, (box?.width ?? 0) * (step % 2 ? 0.2 : 0.8), (box?.height ?? 0) * 0.5)
        if (step === steps.length - 1) setTouring(false)
      }, SCENE_MS * (step + 1))
    )

    return () => timers.forEach(window.clearTimeout)
  }, [still, touring, scenes, goTo])

  useEffect(() => () => window.clearTimeout(wipeTimer.current), [])

  const selectScene = (next, event) => {
    setTouring(false)
    const box = stageRef.current.getBoundingClientRect()
    goTo(next, event.clientX - box.left, event.clientY - box.top)
  }

  const replay = () => {
    setIndex(0)
    setRun((value) => value + 1)
    setTouring(true)
  }

  if (scenes.length === 0) {
    const theme = sectionTheme(null)
    return (
      <section className="stage" style={{ '--stage-bg': theme.bg, '--stage-fg': theme.fg, '--stage-pop': theme.pop }}>
        <div className="stage-inner">
          <h1 className="stage-title">Henüz makale yayımlanmadı</h1>
          <p className="text-lg">Öne çıkan makaleler yayımlanır yayımlanmaz burada görünecek.</p>
        </div>
      </section>
    )
  }

  const article = scenes[index]
  const theme = sectionTheme(article.category)
  const glyph = (article.category?.name || article.title).charAt(0).toLocaleUpperCase('tr-TR')

  return (
    <section
      ref={stageRef}
      className={`stage ${still ? '' : 'stage-play'}`}
      style={{ '--stage-bg': theme.bg, '--stage-fg': theme.fg, '--stage-pop': theme.pop }}
      aria-label="Seçilen makaleler"
    >
      {wipe && (
        <div
          key={wipe.id}
          className="stage-wipe"
          style={{ '--wipe-bg': wipe.bg, '--wipe-x': `${wipe.x}px`, '--wipe-y': `${wipe.y}px` }}
        />
      )}
      <div key={`glyph-${index}-${run}`} className="stage-glyph" aria-hidden="true">{glyph}</div>

      <div className="stage-inner">
        {scenes.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Bir makale seçin">
            {scenes.map((scene, sceneIndex) => (
              <button
                key={scene.id}
                type="button"
                className="stage-chip"
                aria-pressed={sceneIndex === index}
                onClick={(event) => selectScene(sceneIndex, event)}
              >
                {sceneLabel(scene, scenes)}
              </button>
            ))}
          </div>
        )}

        <div key={`scene-${index}-${run}`} className="grid gap-5">
          <Headline text={article.title} />
          {article.excerpt && <p className="max-w-[38em] text-lg">{article.excerpt}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link className="stage-cta" to={`/article/${article.slug}`}>Makaleyi oku</Link>
          <span>{formatReadingTime(article.readingMinutes)}</span>
          {!still && scenes.length > 1 && (
            <button type="button" className="underline underline-offset-4" onClick={replay}>Yeniden oynat</button>
          )}
        </div>
      </div>
    </section>
  )
}

export default Stage
