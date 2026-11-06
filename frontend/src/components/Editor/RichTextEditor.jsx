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
            toast.success('Görsel yüklendi')
          } else {
            toast.error('Görsel yüklenemedi')
          }
        } catch (error) {
          toast.error('Görsel yüklenemedi')
        }
      }
    }
    input.click()
  }

  const addLink = () => {
    const url = prompt('URL girin:')
    if (url) {
      editor.chain().focus().setLink({ href: url }).run()
    }
  }

  const addVideo = () => {
    const url = prompt('YouTube video bağlantısını girin:')
    if (!url) return

    const added = editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run()
    if (added) {
      toast.success('Video eklendi')
    } else {
      toast.error('Bağlantı geçerli bir YouTube videosu değil')
    }
  }

  if (!editor) {
    return null
  }

  return (
    <div className="border border-line rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="bg-paper border-b border-line p-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('bold') ? 'bg-gray-300' : ''
          }`}
          title="Kalın"
        >
          <Bold className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('italic') ? 'bg-gray-300' : ''
          }`}
          title="İtalik"
        >
          <Italic className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('heading', { level: 1 }) ? 'bg-gray-300' : ''
          }`}
          title="Başlık 1"
        >
          <Heading1 className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('heading', { level: 2 }) ? 'bg-gray-300' : ''
          }`}
          title="Başlık 2"
        >
          <Heading2 className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('bulletList') ? 'bg-gray-300' : ''
          }`}
          title="Madde işaretli liste"
        >
          <List className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('orderedList') ? 'bg-gray-300' : ''
          }`}
          title="Numaralı liste"
        >
          <ListOrdered className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('blockquote') ? 'bg-gray-300' : ''
          }`}
          title="Alıntı"
        >
          <Quote className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('codeBlock') ? 'bg-gray-300' : ''
          }`}
          title="Kod"
        >
          <Code className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={handleImageUpload}
          className="p-2 rounded hover:bg-paper"
          title="Görsel ekle"
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={addLink}
          className={`p-2 rounded hover:bg-paper ${
            editor.isActive('link') ? 'bg-gray-300' : ''
          }`}
          title="Bağlantı ekle"
        >
          <LinkIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={addVideo}
          className="p-2 rounded hover:bg-paper bg-red-50 hover:bg-red-100"
          title="YouTube videosu ekle"
        >
          <Video className="w-5 h-5 text-red-600" />
        </button>
      </div>

      {/* Editor */}
      <EditorContent editor={editor} className="prose max-w-none p-4" />
    </div>
  )
}

export default RichTextEditor
