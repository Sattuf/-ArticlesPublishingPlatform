import { ChevronLeft as ChevronPrevious, ChevronRight as ChevronNext } from 'lucide-react'

function Pagination({ currentPage, totalPages, onPageChange }) {
    if (totalPages <= 1) return null

    const pages = []
    for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
    }

    return (
        <div className="flex justify-center items-center space-x-2 mt-8">
            <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-line text-ink-soft hover:bg-paper disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Önceki sayfa"
            >
                <ChevronPrevious size={20} />
            </button>

            <div className="flex items-center space-x-1">
                {pages.map((page) => {
                    // Show first page, last page, current page, and pages around current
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
                                        : 'text-ink-soft hover:bg-paper border border-line'
                                    }`}
                            >
                                {page}
                            </button>
                        )
                    } else if (
                        page === currentPage - 2 ||
                        page === currentPage + 2
                    ) {
                        return (
                            <span key={page} className="px-2 text-ink-soft">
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
                className="p-2 rounded-lg border border-line text-ink-soft hover:bg-paper disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Sonraki sayfa"
            >
                <ChevronNext size={20} />
            </button>
        </div>
    )
}

export default Pagination
