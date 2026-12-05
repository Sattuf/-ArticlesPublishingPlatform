// Sayfalama bileşeni: ilk/son sayfayı, geçerli sayfayı ve komşularını gösterir.
import { ChevronRight, ChevronLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

function Pagination({ currentPage, totalPages, onPageChange }) {
    const { t } = useTranslation()
    if (totalPages <= 1) return null

    const pages = []
    for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
    }

    // Oklar yazı yönüne göre döner: sağdan sola dillerde (Arapça) ters çevrilir
    return (
        <div className="flex justify-center items-center gap-2 mt-8">
            <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label={t('common.previous')}
            >
                <ChevronLeft size={20} className="rtl:rotate-180" />
            </button>

            <div className="flex items-center gap-1">
                {pages.map((page) => {
                    // İlk, son, geçerli sayfa ve hemen yanındakiler gösterilir
                    if (
                        page === 1 ||
                        page === totalPages ||
                        (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                        return (
                            <button
                                key={page}
                                onClick={() => onPageChange(page)}
                                className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-medium transition-colors ${currentPage === page
                                        ? 'bg-primary-600 text-white shadow-sm'
                                        : 'text-gray-600 hover:bg-gray-50 border border-gray-200'
                                    }`}
                            >
                                {page}
                            </button>
                        )
                    } else if (
                        page === currentPage - 2 ||
                        page === currentPage + 2
                    ) {
                        // Atlanan sayfalar için üç nokta
                        return (
                            <span key={page} className="px-2 text-gray-400">
                                ...
                            </span>
                        )
                    }
                    return null
                })}
            </div>

            <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label={t('common.next')}
            >
                <ChevronRight size={20} className="rtl:rotate-180" />
            </button>
        </div>
    )
}

export default Pagination
