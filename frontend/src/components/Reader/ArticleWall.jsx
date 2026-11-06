import { Link, useNavigate } from 'react-router-dom'
import { Eye, Heart, MessageCircle } from 'lucide-react'
import { formatReadingTime, sectionTheme } from '../../constants/sections'

// Every sixth article leads a block of the wall; the others stay quiet or colourful in turn.
function tileLayout(index, total) {
  if (total === 1) return { className: 'tile-full', colored: true }
  const leads = index % 6 === 0
  if (leads) return { className: total >= 3 ? 'tile-big tile-tall' : 'tile-big', colored: true }
  return { className: '', colored: index % 3 === 1 }
}

function Tile({ article, index, total }) {
  const navigate = useNavigate()
  const theme = sectionTheme(article.category)
  const { className, colored } = tileLayout(index, total)
  const style = colored
    ? { '--tile-bg': theme.bg, '--tile-fg': theme.fg }
    : { '--tile-mark': theme.bg }

  return (
    <Link
      to={`/article/${article.slug}`}
      className={`tile ${className} ${colored ? '' : 'tile-plain'}`}
      style={style}
    >
      <span className="text-sm font-medium">
        {!colored && <i className="tile-mark" aria-hidden="true" />}
        {article.category?.name ? `${article.category.name}, ` : ''}
        {formatReadingTime(article.readingMinutes)}
      </span>

      <span className="grid gap-2">
        <h3 className="tile-title">{article.title}</h3>
        {article.excerpt && <p className="tile-peek">{article.excerpt}</p>}
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <button
            type="button"
            className="font-medium underline-offset-4 hover:underline"
            onClick={(event) => {
              // The whole tile is already a link, and links cannot be nested.
              event.preventDefault()
              navigate(`/author/${article.author?.id}`)
            }}
          >
            {article.author?.displayName || 'Yazar'}
          </button>
          <span className="flex items-center gap-1" title="Görüntülenme"><Eye size={14} aria-hidden="true" />{article.viewCount || 0}</span>
          <span className="flex items-center gap-1" title="Beğeniler"><Heart size={14} aria-hidden="true" />{article.reactionsCount || 0}</span>
          <span className="flex items-center gap-1" title="Yorumlar"><MessageCircle size={14} aria-hidden="true" />{article.commentsCount || 0}</span>
        </span>
      </span>
    </Link>
  )
}

function ArticleWall({ articles }) {
  return (
    <div className="wall">
      {articles.map((article, index) => (
        <Tile key={article.id} article={article} index={index} total={articles.length} />
      ))}
    </div>
  )
}

export default ArticleWall
