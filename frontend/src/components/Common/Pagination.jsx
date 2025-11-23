import React from 'react'
import { ChevronRight, ChevronLeft } from 'lucide-react'

function Pagination({ currentPage, totalPages, onPageChange }) {
    if (totalPages <= 1) return null

    const pages = []
    for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
    }

    return (
        <div className="flex justify-center items-center space-x-2 space-x-reverse mt-8">
            <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="الصفحة السابقة"
            >
                <ChevronRight size={20} />
            </button>

            <div className="flex items-center space-x-1 space-x-reverse">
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
                aria-label="الصفحة التالية"
            >
                <ChevronLeft size={20} />
            </button>
        </div>
    )
}

export default Pagination
