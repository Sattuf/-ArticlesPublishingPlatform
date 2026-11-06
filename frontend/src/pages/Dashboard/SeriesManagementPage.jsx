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
      toast.error('Seriler alınamadı')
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
      toast.success('Seri oluşturuldu')
      setShowCreateModal(false)
      setFormData({ title: '', description: '' })
      fetchSeries()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Seri oluşturulamadı')
    }
  }

  const handleEdit = async (e) => {
    e.preventDefault()
    try {
      await api.put(`/series/${selectedSeries.id}`, formData)
      toast.success('Seri güncellendi')
      setShowEditModal(false)
      setSelectedSeries(null)
      setFormData({ title: '', description: '' })
      fetchSeries()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Seri güncellenemedi')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Bu seriyi silmek istediğinizden emin misiniz? Makaleler seriden çıkarılır.')) {
      return
    }

    try {
      await api.delete(`/series/${id}`)
      toast.success('Seri silindi')
      fetchSeries()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Seri silinemedi')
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
        <h1 className="text-3xl font-bold text-ink">Makale serilerini yönet</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Yeni seri
        </button>
      </div>

      {series.length === 0 ? (
        <div className="bg-surface rounded-lg shadow-md p-12 text-center">
          <BookOpen className="w-16 h-16 mx-auto text-ink-soft mb-4" />
          <p className="text-ink-soft text-lg mb-4">Henüz makale serisi yok</p>
          <p className="text-ink-soft mb-6">Makalelerinizi düzenlemek için yeni bir seri oluşturun</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700"
          >
            Yeni seri oluştur
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {series.map((seriesItem) => (
            <div
              key={seriesItem.id}
              className="bg-surface rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-bold text-ink">{seriesItem.title}</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEditModal(seriesItem)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                    title="Düzenle"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(seriesItem.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                    title="Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {seriesItem.description && (
                <p className="text-ink-soft mb-4 line-clamp-3">{seriesItem.description}</p>
              )}
              <div className="text-sm text-ink-soft">
                <p>Makale sayısı: {seriesItem.items?.length || 0}</p>
                <p>Oluşturulma tarihi: {new Date(seriesItem.createdAt).toLocaleDateString('tr-TR')}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-ink mb-4">Yeni seri oluştur</h2>
            <form onSubmit={handleCreate}>
              <div className="mb-4">
                <label className="block text-ink mb-2 font-medium">Seri başlığı</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Örnek: React öğrenme serisi"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-ink mb-2 font-medium">Açıklama (isteğe bağlı)</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows="4"
                  placeholder="Seri için kısa açıklama..."
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={closeModals}
                  className="px-4 py-2 border border-line rounded-lg hover:bg-paper"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedSeries && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-ink mb-4">Seriyi düzenle</h2>
            <form onSubmit={handleEdit}>
              <div className="mb-4">
                <label className="block text-ink mb-2 font-medium">Seri başlığı</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-ink mb-2 font-medium">Açıklama (isteğe bağlı)</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows="4"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={closeModals}
                  className="px-4 py-2 border border-line rounded-lg hover:bg-paper"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  Değişiklikleri kaydet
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

