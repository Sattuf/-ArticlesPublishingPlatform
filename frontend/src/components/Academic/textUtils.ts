// Yapay zekâ araçlarının ortak yardımcıları: hata mesajı, panoya kopyalama, metin/HTML dönüşümü.
import toast from 'react-hot-toast'
import i18n from '../../i18n'
import type { ApiError } from '../../services/api'

export function errorMessage(error: unknown): string {
  const e = error as Partial<ApiError> | undefined
  const body = e?.response?.data as { message?: string } | undefined
  if (e?.status === 429) return i18n.t('academic.rateLimited')
  return body?.message || e?.message || i18n.t('academic.unexpected')
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(i18n.t('academic.copied'))
  } catch {
    toast.error(i18n.t('academic.copyFailed'))
  }
}

/** Plain text → simple HTML paragraphs, for putting AI output back into the rich-text editor. */
export function textToHtml(text: string): string {
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escape(p).replace(/\n/g, '<br>')}</p>`)
    .join('')
}

/** Rich-text HTML → plain text with paragraph breaks. */
export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html.replace(/<\/(p|h[1-6]|li|blockquote)>/gi, '$&\n\n').replace(/<br\s*\/?>/gi, '\n'), 'text/html')
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim()
}
