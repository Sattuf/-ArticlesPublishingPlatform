import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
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
import videoService from '../../services/videoService'

function RichTextEditor({ content, onChange }) {
  const dispatch = useDispatch()

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        inline: true,
        allowBase64: true,
      }),
      Link.configure({
        openOnClick: false,
      }),
    ],
    content,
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

  const addVideo = async () => {
    const url = prompt('أدخل رابط فيديو YouTube أو Vimeo:')
    if (url) {
      try {
        const videoData = await videoService.getVideoThumbnail(url)
        
        // إنشاء HTML للفيديو مع الصورة المصغرة
        const videoHTML = `
          <div class="video-embed" data-video-url="${videoData.videoUrl}" data-embed-url="${videoData.embedUrl}">
            <div class="video-thumbnail" style="position: relative; cursor: pointer;">
              <img src="${videoData.thumbnailUrl}" alt="${videoData.title}" style="width: 100%; max-width: 640px; border-radius: 8px;" />
              <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 68px; height: 48px;">
                <svg viewBox="0 0 68 48" width="68" height="48">
                  <path d="M66.52,7.74c-0.78-2.93-2.49-5.41-5.42-6.19C55.79,.13,34,0,34,0S12.21,.13,6.9,1.55 C3.97,2.33,2.27,4.81,1.48,7.74C0.06,13.05,0,24,0,24s0.06,10.95,1.48,16.26c0.78,2.93,2.49,5.41,5.42,6.19 C12.21,47.87,34,48,34,48s21.79-0.13,27.1-1.55c2.93-0.78,4.64-3.26,5.42-6.19C67.94,34.95,68,24,68,24S67.94,13.05,66.52,7.74z" fill="#f00"></path>
                  <path d="M 45,24 27,14 27,34" fill="#fff"></path>
                </svg>
              </div>
            </div>
            <p style="margin-top: 8px; font-size: 14px; color: #666;">
              <strong>${videoData.title}</strong> - ${videoData.provider}
            </p>
          </div>
        `
        
        editor.chain().focus().insertContent(videoHTML).run()
        toast.success('تم إضافة الفيديو بنجاح')
      } catch (error) {
        toast.error('فشل تحميل معلومات الفيديو. تأكد من صحة الرابط.')
      }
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
          title="إضافة فيديو YouTube/Vimeo"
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
