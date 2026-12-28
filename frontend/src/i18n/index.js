// Uygulamanın çoklu dil (i18n) yapılandırması.
// Varsayılan dil Türkçe'dir; kullanıcı Arapça'ya geçebilir. Seçim tarayıcıda saklanır.
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

// Her bölümün çevirileri ayrı dosyalardadır: locales/<dil>/<bölüm>.json
const trFiles = import.meta.glob('./locales/tr/*.json', { eager: true })
const arFiles = import.meta.glob('./locales/ar/*.json', { eager: true })

// Dosyaları { bölüm: { anahtar: metin } } biçiminde tek bir nesnede birleştirir
const merge = (files) =>
  Object.fromEntries(
    Object.entries(files).map(([path, mod]) => [path.split('/').pop().replace('.json', ''), mod.default])
  )

export const LANGUAGES = {
  tr: { label: 'Türkçe', dir: 'ltr' },
  ar: { label: 'العربية', dir: 'rtl' },
}

const STORAGE_KEY = 'lang'
const saved = localStorage.getItem(STORAGE_KEY)
const initialLanguage = saved && LANGUAGES[saved] ? saved : 'tr'

// Sayfanın dilini ve yazı yönünü (Türkçe: soldan sağa, Arapça: sağdan sola) günceller
const applyDocumentLanguage = (lng) => {
  const lang = LANGUAGES[lng] ? lng : 'tr'
  document.documentElement.lang = lang
  document.documentElement.dir = LANGUAGES[lang].dir
}

i18n.use(initReactI18next).init({
  resources: {
    tr: { translation: merge(trFiles) },
    ar: { translation: merge(arFiles) },
  },
  lng: initialLanguage,
  fallbackLng: 'tr',
  interpolation: { escapeValue: false }, // React zaten XSS'e karşı kaçış yapar
  returnNull: false,
  returnEmptyString: true, // boş çeviriler (ör. home.welcomeBefore) anahtar adı olarak görünmesin
})

applyDocumentLanguage(initialLanguage)
i18n.on('languageChanged', (lng) => {
  localStorage.setItem(STORAGE_KEY, lng)
  applyDocumentLanguage(lng)
})

// Tarih ve sayıları seçili dile göre biçimlendirmek için yerel ayar kodu
export const localeOf = (lng) => (lng === 'ar' ? 'ar' : 'tr-TR')

export default i18n
