// Bağımsız çalışma alanı: herhangi bir akademik metni yapıştırıp tüm LLM araçlarını kullanma.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react'
import AcademicAssistant from '../components/Academic/AcademicAssistant'
import academicAiService from '../services/academicAiService'
import type { AIStatus } from '../types/academic'

const SAMPLE = `Büyük dil modelleri, bir dizideki bir sonraki kelimeyi tahmin etmek üzere çok büyük metin derlemleri üzerinde eğitilen derin sinir ağlarıdır. Bunların çoğu 2017'de önerilen Transformer mimarisine dayanır; bu mimarideki dikkat mekanizması, modelin bir cümledeki her kelime çifti arasındaki ilişkiyi tartmasını sağlar.

Bu modeller iki aşamada geliştirilir. Ön eğitim sırasında model, etiketlenmemiş metinlerden dilin genel yapısını öğrenir. İnce ayar sırasında ise yanıtlarının daha yararlı ve güvenli olması için göreve özgü verilerle veya insan geri bildirimiyle uyarlanır. Böylece tek bir model özetleme, çeviri, soru yanıtlama ve metin düzenleme yapabilir.

Ancak büyük dil modellerinin önemli sınırlamaları vardır. Bazen doğru olmayan bilgiler üretirler; buna halüsinasyon denir. Eğitim verisindeki önyargılar da çıktılarına yansıyabilir. Bu nedenle akademik çalışmalarda yardımcı olarak kullanılmalı ve ürettikleri bilgiler birincil kaynaklarla doğrulanmalıdır.`

export default function AIStudioPage() {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [status, setStatus] = useState<AIStatus | null>(null)
  const textRef = useRef(text)
  textRef.current = text

  useEffect(() => {
    academicAiService.status().then(setStatus).catch(() => setStatus(null))
  }, [])

  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const activeModel = status?.providers.find((p) => p.name === status.activeProvider)?.model ?? ''

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="mb-2 flex items-center gap-2 text-3xl font-bold text-gray-800">
          <Sparkles className="h-8 w-8 text-primary-600" /> {t('academic.studio.title')}
        </h1>
        <p className="text-gray-600">
          {t('academic.studio.intro')} {t('academic.studio.introLang')}
        </p>
        {status && (
          <p
            className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
              status.llmEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {status.llmEnabled
              ? t('academic.studio.active', { provider: status.activeProvider, model: activeModel })
              : t('academic.studio.noKey')}
          </p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="studio-text" className="font-semibold text-gray-700">
              {t('academic.studio.text')}
            </label>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-gray-500">{t('academic.studio.words', { count: words })}</span>
              <button type="button" onClick={() => setText(SAMPLE)} className="text-primary-600 hover:underline">
                {t('academic.studio.sample')}
              </button>
              {text && (
                <button type="button" onClick={() => setText('')} className="text-gray-500 hover:underline">
                  {t('academic.studio.clear')}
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
            placeholder={t('academic.studio.placeholder')}
            className="w-full rounded-xl border border-gray-300 px-3 py-2 leading-7 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          />
        </div>

        <AcademicAssistant
          tabs={['summary', 'concepts', 'quiz', 'language']}
          getSource={() => (textRef.current.trim() ? { text: textRef.current } : null)}
          getText={() => textRef.current}
          onApply={setText}
          title={t('academic.studio.tools')}
        />
      </div>
    </div>
  )
}
