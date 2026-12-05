// Zengin metin düzenleyici (TipTap): kalın/italik, başlıklar, listeler, alıntı, kod,
// görsel yükleme, bağlantı ve YouTube videosu ekleme.
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import Youtube from '@tiptap/extension-youtube'
import { useDispatch } from 'react-redux'
import { uploadImage } from '../../store/slices/editorSlice'
import toast from 'react-hot-toast'
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Code,
  ImageIcon,
  Link as LinkIcon,
  Heading1,
  Heading2,
  Video,
} from 'lucide-react'

function RichTextEditor({ content, onChange }) {
  const { t } = useTranslation()
  const dispatch = useDispatch()

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false }),
      Youtube.configure({
        nocookie: true,
        controls: true,
      }),
      Image.configure({
        inline: true,
        allowBase64: true,
      }),
      Link.configure({
        openOnClick: false,
      }),
    ],
    content,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  // useEditor içeriği yalnızca oluşturulurken bir kez okur. İçerik dışarıdan değiştiğinde
  // (temizlenen taslak veya yüklenmesi biten makale) düzenleyiciyi eşitle.
  useEffect(() => {
    if (!editor) return
    const next = content || ''
    if (next !== editor.getHTML()) {
      editor.commands.setContent(next, { emitUpdate: false })
    }
  }, [content, editor])

  const handleImageUpload = async () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async (e) => {
      const file = e.target.files[0]
      if (file) {
        try {
          const result = await dispatch(uploadImage(file))
          if (uploadImage.fulfilled.match(result)) {
            editor.chain().focus().setImage({ src: result.payload }).run()
            toast.success(t('editor.uploadSuccess'))
          } else {
            toast.error(t('editor.uploadFailed'))
          }
        } catch (error) {
          toast.error(t('editor.uploadFailed'))
        }
      }
    }
    input.click()
  }

  const addLink = () => {
    const url = prompt(t('editor.enterUrl'))
    if (url) {
      editor.chain().focus().setLink({ href: url }).run()
    }
  }

  const addVideo = () => {
    const url = prompt(t('editor.enterYoutube'))
    if (!url) return

    const added = editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run()
    if (added) {
      toast.success(t('editor.videoAdded'))
    } else {
      toast.error(t('editor.invalidYoutube'))
    }
  }

  if (!editor) {
    return null
  }

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* Araç çubuğu */}
      <div className="bg-gray-100 border-b border-gray-300 p-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('bold') ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.bold')}
        >
          <Bold className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('italic') ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.italic')}
        >
          <Italic className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('heading', { level: 1 }) ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.h1')}
        >
          <Heading1 className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('heading', { level: 2 }) ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.h2')}
        >
          <Heading2 className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('bulletList') ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.bullet')}
        >
          <List className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('orderedList') ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.ordered')}
        >
          <ListOrdered className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('blockquote') ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.quote')}
        >
          <Quote className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('codeBlock') ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.code')}
        >
          <Code className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={handleImageUpload}
          className="p-2 rounded hover:bg-gray-200"
          title={t('editor.tb.image')}
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={addLink}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('link') ? 'bg-gray-300' : ''
          }`}
          title={t('editor.tb.link')}
        >
          <LinkIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={addVideo}
          className="p-2 rounded hover:bg-gray-200 bg-red-50 hover:bg-red-100"
          title={t('editor.tb.video')}
        >
          <Video className="w-5 h-5 text-red-600" />
        </button>
      </div>

      {/* Düzenleme alanı */}
      <EditorContent editor={editor} className="prose max-w-none p-4" />
    </div>
  )
}

export default RichTextEditor
