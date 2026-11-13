import { useEffect } from 'react'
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

  // Keep the editor in sync when the content is replaced from outside (loaded draft, AI suggestions).
  useEffect(() => {
    if (editor && !editor.isDestroyed && content !== undefined && content !== editor.getHTML()) {
      editor.commands.setContent(content || '', { emitUpdate: false })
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
            toast.success('تم رفع الصورة بنجاح')
          } else {
            toast.error('فشل رفع الصورة')
          }
        } catch (error) {
          toast.error('فشل رفع الصورة')
        }
      }
    }
    input.click()
  }

  const addLink = () => {
    const url = prompt('أدخل رابط URL:')
    if (url) {
      editor.chain().focus().setLink({ href: url }).run()
    }
  }

  const addVideo = () => {
    const url = prompt('أدخل رابط فيديو YouTube:')
    if (!url) return

    const added = editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run()
    if (added) {
      toast.success('تم إضافة الفيديو بنجاح')
    } else {
      toast.error('الرابط ليس فيديو YouTube صالحًا')
    }
  }

  if (!editor) {
    return null
  }

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="bg-gray-100 border-b border-gray-300 p-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('bold') ? 'bg-gray-300' : ''
          }`}
          title="غامق"
        >
          <Bold className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('italic') ? 'bg-gray-300' : ''
          }`}
          title="مائل"
        >
          <Italic className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('heading', { level: 1 }) ? 'bg-gray-300' : ''
          }`}
          title="عنوان 1"
        >
          <Heading1 className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('heading', { level: 2 }) ? 'bg-gray-300' : ''
          }`}
          title="عنوان 2"
        >
          <Heading2 className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('bulletList') ? 'bg-gray-300' : ''
          }`}
          title="قائمة نقطية"
        >
          <List className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('orderedList') ? 'bg-gray-300' : ''
          }`}
          title="قائمة مرقمة"
        >
          <ListOrdered className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('blockquote') ? 'bg-gray-300' : ''
          }`}
          title="اقتباس"
        >
          <Quote className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('codeBlock') ? 'bg-gray-300' : ''
          }`}
          title="كود"
        >
          <Code className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={handleImageUpload}
          className="p-2 rounded hover:bg-gray-200"
          title="إضافة صورة"
        >
          <ImageIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={addLink}
          className={`p-2 rounded hover:bg-gray-200 ${
            editor.isActive('link') ? 'bg-gray-300' : ''
          }`}
          title="إضافة رابط"
        >
          <LinkIcon className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={addVideo}
          className="p-2 rounded hover:bg-gray-200 bg-red-50 hover:bg-red-100"
          title="إضافة فيديو YouTube"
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
