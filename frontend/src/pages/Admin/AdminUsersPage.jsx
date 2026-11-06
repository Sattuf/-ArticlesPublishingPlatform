import { useEffect, useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { Shield, Mail, CheckCircle, Trash2 } from 'lucide-react'

function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const response = await api.get('/admin/users')
      setUsers(response.data.users)
    } catch (error) {
      toast.error(error.message || 'Kullanıcılar alınamadı')
    } finally {
      setLoading(false)
    }
  }

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole })
      toast.success('Rol değiştirildi')
      fetchUsers()
    } catch (error) {
      toast.error('Rol değiştirilemedi')
    }
  }

  const handleStatusToggle = async (userId, isActive) => {
    try {
      await api.put(`/admin/users/${userId}/status`, { isActive: !isActive })
      toast.success(isActive ? 'Hesap devre dışı bırakıldı' : 'Hesap etkinleştirildi')
      fetchUsers()
    } catch (error) {
      toast.error('Hesap durumu değiştirilemedi')
    }
  }

  const handleConfirmEmail = async (userId) => {
    try {
      await api.post(`/admin/users/${userId}/confirm-email`)
      toast.success('E-posta doğrulandı')
      fetchUsers()
    } catch (error) {
      toast.error(error.response?.data?.message || 'E-posta doğrulanamadı')
    }
  }

  const handleDeleteUser = async (userId, userEmail) => {
    // تأكيد قبل الحذف
    const confirmed = window.confirm(
      `Hesabı kalıcı olarak silmek istediğinizden emin misiniz?\n\nE-posta: ${userEmail}\n\n⚠️ Uyarı: Bu işlem geri alınamaz!`
    )

    if (!confirmed) {
      return
    }

    try {
      await api.delete(`/admin/users/${userId}`)
      toast.success('Hesap silindi')
      fetchUsers()
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Hesap silinemedi'
      toast.error(errorMessage)
    }
  }

  if (loading) {
    return <div className="text-center py-12">Yükleniyor...</div>
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Shield className="w-8 h-8 text-primary-600" />
        <h1 className="text-3xl font-bold text-ink">Kullanıcı yönetimi</h1>
      </div>

      <div className="bg-surface rounded-lg shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-paper border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">Ad</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">E-posta</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">Rol</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">Durum</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">E-posta doğrulandı</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-paper">
                <td className="px-6 py-4 font-medium text-ink">{user.displayName}</td>
                <td className="px-6 py-4 text-ink-soft">{user.email}</td>
                <td className="px-6 py-4">
                  <select
                    value={user.role}
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                    className="border border-line rounded px-2 py-1 text-sm"
                  >
                    <option value="Reader">Okur</option>
                    <option value="Author">Yazar</option>
                    <option value="Admin">Yönetici</option>
                  </select>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 rounded-full text-xs ${
                      user.isActive
                        ? 'bg-green-200 text-green-800'
                        : 'bg-red-200 text-red-800'
                    }`}
                  >
                    {user.isActive ? 'Aktif' : 'Devre dışı'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 rounded-full text-xs flex items-center gap-1 w-fit ${
                      user.emailConfirmed
                        ? 'bg-green-200 text-green-800'
                        : 'bg-yellow-200 text-yellow-800'
                    }`}
                  >
                    {user.emailConfirmed ? (
                      <>
                        <CheckCircle size={14} />
                        <span>Doğrulandı</span>
                      </>
                    ) : (
                      <>
                        <Mail size={14} />
                        <span>Doğrulanmadı</span>
                      </>
                    )}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => handleStatusToggle(user.id, user.isActive)}
                      className={`px-3 py-1 rounded text-sm ${
                        user.isActive
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                    >
                      {user.isActive ? 'Devre dışı bırak' : 'Etkinleştir'}
                    </button>
                    {!user.emailConfirmed && (
                      <>
                        <button
                          onClick={() => handleConfirmEmail(user.id)}
                          className="px-3 py-1 rounded text-sm bg-blue-100 text-blue-700 hover:bg-blue-200 flex items-center gap-1"
                          title="E-postayı elle doğrula"
                        >
                          <CheckCircle size={14} />
                          <span>Doğrula</span>
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDeleteUser(user.id, user.email)}
                      className="px-3 py-1 rounded text-sm bg-red-600 text-white hover:bg-red-700 flex items-center gap-1 transition-colors"
                      title="Hesabı kalıcı olarak sil"
                    >
                      <Trash2 size={14} />
                      <span>Sil</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AdminUsersPage
