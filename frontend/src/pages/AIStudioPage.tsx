import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import AcademicAssistant from '../components/Academic/AcademicAssistant'
import academicAiService from '../services/academicAiService'
import type { AIStatus } from '../types/academic'

const SAMPLE = `Large language models are deep neural networks trained on very large text corpora to predict the next word in a sequence. Most of them are based on the Transformer architecture proposed in 2017, whose attention mechanism lets the model weigh the relationship between every pair of words in a sentence.

These models are developed in two stages. During pre-training the model learns the general structure of language from unlabelled text. During fine-tuning it is adapted with task-specific data or human feedback so that its answers become more useful and safer. As a result, a single model can summarise, translate, answer questions and edit texts.

However, large language models have important limitations. They sometimes produce information that is not true, which is called hallucination, and biases in the training data can be reflected in their outputs. For this reason, in academic work they should be used as assistants, and the information they produce must be verified against primary sources.`

/**
 * Standalone workspace: paste any academic text and use all LLM tools on it.
 */
export default function AIStudioPage() {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<AIStatus | null>(null)
  const textRef = useRef(text)
  textRef.current = text

  useEffect(() => {
    academicAiService.status().then(setStatus).catch(() => setStatus(null))
  }, [])

  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="mb-2 flex items-center gap-2 text-3xl font-bold text-gray-800">
          <Sparkles className="h-8 w-8 text-primary-600" /> استوديو الذكاء الاصطناعي الأكاديمي
        </h1>
        <p className="text-gray-600">
          الصق نص مقال أو فصل من كتاب، ثم احصل على ملخص، والمفاهيم الأساسية، وأسئلة مراجعة تفاعلية، أو دقّق لغته وحسّن أسلوبه وأعد صياغته.
          تُكتب النتائج بلغة النص نفسه (العربية، التركية، الإنجليزية...).
        </p>
        {status && (
          <p className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${status.llmEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
            {status.llmEnabled ? `المزود النشط: ${status.activeProvider}` : 'لا يوجد مفتاح LLM مضبوط — تعمل الأدوات بخوارزميات محلية مبسطة'}
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="studio-text" className="font-semibold text-gray-700">النص</label>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-gray-500">{words.toLocaleString()} كلمة</span>
              <button type="button" onClick={() => setText(SAMPLE)} className="text-primary-600 hover:underline">
                نص تجريبي
              </button>
              {text && (
                <button type="button" onClick={() => setText('')} className="text-gray-500 hover:underline">
                  مسح
                </button>
              )}
            </div>
          </div>
          <textarea
            id="studio-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={22}
            dir="auto"
            placeholder="الصق النص الأكاديمي هنا..."
            className="w-full rounded-xl border border-gray-300 px-3 py-2 leading-7 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          />
        </div>

        <AcademicAssistant
          tabs={['summary', 'concepts', 'quiz', 'language']}
          getSource={() => (textRef.current.trim() ? { text: textRef.current } : null)}
          getText={() => textRef.current}
          onApply={setText}
          title="الأدوات"
        />
      </div>
    </div>
  )
}
