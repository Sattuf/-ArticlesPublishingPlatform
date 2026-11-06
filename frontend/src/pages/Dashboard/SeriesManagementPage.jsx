import { useCallback, useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { Plus, Edit, Trash2, BookOpen, Loader2 } from 'lucide-react'

function SeriesManagementPage() {
  const { user } = useSelector((state) => state.auth)
  const [series, setSeries] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedSeries, setSelectedSeries] = useState(null)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
  })

  const fetchSeries = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.get(`/series/author/${user.userId}`)
      setSeries(response.data)
    } catch (error) {
      console.error('Error fetching series:', error)
      toast.error('فشل في جلب السلاسل')
    } finally {
      setLoading(false)
    }
  }, [user.userId])

  useEffect(() => {
    fetchSeries()
  }, [fetchSeries])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await api.post('/series', formData)
      toast.success('تم إنشاء السلسلة بنجاح')
      setShowCreateModal(false)
      setFormData({ title: '', description: '' })
      fetchSeries()
    } catch (error) {
      toast.error(error.response?.data?.message || 'فشل في إنشاء السلسلة')
    }
  }

  const handleEdit = async (e) => {
    e.preventDefault()
    try {
      await api.put(`/series/${selectedSeries.id}`, formData)
      toast.success('تم تحديث السلسلة بنجاح')
      setShowEditModal(false)
      setSelectedSeries(null)
      setFormData({ title: '', description: '' })
      fetchSeries()
    } catch (error) {
      toast.error(error.response?.data?.message || 'فشل في تحديث السلسلة')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه السلسلة؟ سيتم إزالة جميع المقالات المرتبطة بها.')) {
      return
    }

    try {
      await api.delete(`/series/${id}`)
      toast.success('تم حذف السلسلة بنجاح')
      fetchSeries()
    } catch (error) {
      toast.error(error.response?.data?.message || 'فشل في حذف السلسلة')
    }
  }

  const openEditModal = (seriesItem) => {
    setSelectedSeries(seriesItem)
    setFormData({
      title: seriesItem.title,
      description: seriesItem.description || '',
    })
    setShowEditModal(true)
  }

  const closeModals = () => {
    setShowCreateModal(false)
    setShowEditModal(false)
    setSelectedSeries(null)
    setFormData({ title: '', description: '' })
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">إدارة سلاسل المقالات</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          سلسلة جديدة
        </button>
      </div>

      {series.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <BookOpen className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 text-lg mb-4">لا توجد سلاسل مقالات بعد</p>
          <p className="text-gray-500 mb-6">أنشئ سلسلة جديدة لتنظيم مقالاتك</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700"
          >
            إنشاء سلسلة جديدة
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {series.map((seriesItem) => (
            <div
              key={seriesItem.id}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-gray-800">{seriesItem.title}</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(seriesItem)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                    title="تعديل"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(seriesItem.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {seriesItem.description && (
                <p className="text-gray-600 mb-4 line-clamp-3">{seriesItem.description}</p>
              )}
              <div className="text-sm text-gray-500">
                <p>عدد المقالات: {seriesItem.items?.length || 0}</p>
                <p>تاريخ الإنشاء: {new Date(seriesItem.createdAt).toLocaleDateString('ar-EG')}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">إنشاء سلسلة جديدة</h2>
            <form onSubmit={handleCreate}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2 font-medium">عنوان السلسلة</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="مثال: سلسلة تعلم React"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2 font-medium">الوصف (اختياري)</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows="4"
                  placeholder="وصف مختصر عن السلسلة..."
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={closeModals}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  إنشاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedSeries && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">تعديل السلسلة</h2>
            <form onSubmit={handleEdit}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2 font-medium">عنوان السلسلة</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2 font-medium">الوصف (اختياري)</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows="4"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={closeModals}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  حفظ التغييرات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default SeriesManagementPage

