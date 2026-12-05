import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { Shield, Mail, CheckCircle, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

// Kullanıcı yönetimi (yalnızca yönetici): rol değiştirme, hesabı etkinleştirme/devre dışı bırakma,
// e-postayı elle doğrulama ve hesabı silme

function AdminUsersPage() {
  const { t } = useTranslation()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchUsers = useCallback(async () => {
    try {
      const response = await api.get('/admin/users')
      setUsers(response.data.users)
    } catch (error) {
      toast.error(error.message || t('adminUsers.fetchFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole })
      toast.success(t('adminUsers.roleChanged'))
      fetchUsers()
    } catch (error) {
      toast.error(t('adminUsers.roleFailed'))
    }
  }

  const handleStatusToggle = async (userId, isActive) => {
    try {
      await api.put(`/admin/users/${userId}/status`, { isActive: !isActive })
      toast.success(isActive ? t('adminUsers.deactivated') : t('adminUsers.activated'))
      fetchUsers()
    } catch (error) {
      toast.error(t('adminUsers.statusFailed'))
    }
  }

  const handleConfirmEmail = async (userId) => {
    try {
      await api.post(`/admin/users/${userId}/confirm-email`)
      toast.success(t('adminUsers.emailConfirmed'))
      fetchUsers()
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || t('adminUsers.confirmFailed'))
    }
  }

  const handleDeleteUser = async (userId, userEmail) => {
    // Silmeden önce onay iste
    const confirmed = window.confirm(
      t('adminUsers.confirmDelete', { email: userEmail })
    )

    if (!confirmed) {
      return
    }

    try {
      await api.delete(`/admin/users/${userId}`)
      toast.success(t('adminUsers.deleted'))
      fetchUsers()
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || t('adminUsers.deleteFailed')
      toast.error(errorMessage)
    }
  }

  if (loading) {
    return <div className="text-center py-12">{t('common.loading')}</div>
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Shield className="w-8 h-8 text-primary-600" />
        <h1 className="text-3xl font-bold text-gray-800">{t('adminUsers.title')}</h1>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('adminUsers.colName')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('adminUsers.colEmail')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('adminUsers.colRole')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('adminUsers.colStatus')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('adminUsers.colConfirmed')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('myArticles.colActions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-800">{user.displayName}</td>
                <td className="px-6 py-4 text-gray-600">{user.email}</td>
                <td className="px-6 py-4">
                  <select
                    value={user.role}
                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                    className="border border-gray-300 rounded px-2 py-1 text-sm"
                  >
                    <option value="Reader">{t('roles.Reader')}</option>
                    <option value="Author">{t('roles.Author')}</option>
                    <option value="Admin">{t('roles.Admin')}</option>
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
                    {user.isActive ? t('adminUsers.active') : t('adminUsers.inactive')}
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
                        <span>{t('adminUsers.confirmed')}</span>
                      </>
                    ) : (
                      <>
                        <Mail size={14} />
                        <span>{t('adminUsers.notConfirmed')}</span>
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
                      {user.isActive ? t('adminUsers.deactivate') : t('adminUsers.activate')}
                    </button>
                    {!user.emailConfirmed && (
                      <>
                        <button
                          onClick={() => handleConfirmEmail(user.id)}
                          className="px-3 py-1 rounded text-sm bg-blue-100 text-blue-700 hover:bg-blue-200 flex items-center gap-1"
                          title={t('adminUsers.confirmManually')}
                        >
                          <CheckCircle size={14} />
                          <span>{t('adminUsers.confirm')}</span>
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDeleteUser(user.id, user.email)}
                      className="px-3 py-1 rounded text-sm bg-red-600 text-white hover:bg-red-700 flex items-center gap-1 transition-colors"
                      title={t('adminUsers.deletePermanently')}
                    >
                      <Trash2 size={14} />
                      <span>{t('common.delete')}</span>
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
