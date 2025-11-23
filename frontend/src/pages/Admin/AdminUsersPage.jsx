import { useEffect, useState } from 'react'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { Users, Shield, Mail, CheckCircle, Send, Trash2 } from 'lucide-react'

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
      toast.error('فشل جلب المستخدمين')
    } finally {
      setLoading(false)
    }
  }

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole })
      toast.success('تم تغيير الدور')
      fetchUsers()
    } catch (error) {
      toast.error('فشل تغيير الدور')
    }
  }

  const handleStatusToggle = async (userId, isActive) => {
    try {
      await api.put(`/admin/users/${userId}/status`, { isActive: !isActive })
      toast.success(isActive ? 'تم تعطيل الحساب' : 'تم تفعيل الحساب')
      fetchUsers()
    } catch (error) {
      toast.error('فشل تغيير حالة الحساب')
    }
  }

  const handleConfirmEmail = async (userId) => {
    try {
      await api.post(`/admin/users/${userId}/confirm-email`)
      toast.success('تم تأكيد البريد الإلكتروني بنجاح')
      fetchUsers()
    } catch (error) {
      toast.error(error.response?.data?.message || 'فشل تأكيد البريد الإلكتروني')
    }
  }

  const handleResendConfirmation = async (userId) => {
    try {
      await api.post(`/admin/users/${userId}/resend-confirmation`)
      toast.success('تم إرسال بريد التأكيد بنجاح')
    } catch (error) {
      toast.error(error.response?.data?.message || 'فشل إرسال بريد التأكيد')
    }
  }

  const handleDeleteUser = async (userId, userEmail) => {
    // تأكيد قبل الحذف
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف الحساب نهائياً؟\n\nالبريد الإلكتروني: ${userEmail}\n\n⚠️ تحذير: لا يمكن التراجع عن هذا الإجراء!`
    )

    if (!confirmed) {
      return
    }

    try {
      await api.delete(`/admin/users/${userId}`)
      toast.success('تم حذف الحساب بنجاح')
      fetchUsers()
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'فشل حذف الحساب'
      toast.error(errorMessage)
    }
  }

  if (loading) {
    return <div className="text-center py-12">جاري التحميل...</div>
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-8">
        <Shield className="w-8 h-8 text-primary-600" />
        <h1 className="text-3xl font-bold text-gray-800">إدارة المستخدمين</h1>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">الاسم</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">البريد</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">الدور</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">الحالة</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">البريد مؤكد</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">إجراءات</th>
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
                    <option value="Reader">قارئ</option>
                    <option value="Author">كاتب</option>
                    <option value="Admin">مدير</option>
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
                    {user.isActive ? 'نشط' : 'معطل'}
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
                        <span>مؤكد</span>
                      </>
                    ) : (
                      <>
                        <Mail size={14} />
                        <span>غير مؤكد</span>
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
                      {user.isActive ? 'تعطيل' : 'تفعيل'}
                    </button>
                    {!user.emailConfirmed && (
                      <>
                        <button
                          onClick={() => handleConfirmEmail(user.id)}
                          className="px-3 py-1 rounded text-sm bg-blue-100 text-blue-700 hover:bg-blue-200 flex items-center gap-1"
                          title="تأكيد البريد يدوياً"
                        >
                          <CheckCircle size={14} />
                          <span>تأكيد</span>
                        </button>
                        <button
                          onClick={() => handleResendConfirmation(user.id)}
                          className="px-3 py-1 rounded text-sm bg-purple-100 text-purple-700 hover:bg-purple-200 flex items-center gap-1"
                          title="إعادة إرسال بريد التأكيد"
                        >
                          <Send size={14} />
                          <span>إعادة إرسال</span>
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDeleteUser(user.id, user.email)}
                      className="px-3 py-1 rounded text-sm bg-red-600 text-white hover:bg-red-700 flex items-center gap-1 transition-colors"
                      title="حذف الحساب نهائياً"
                    >
                      <Trash2 size={14} />
                      <span>حذف</span>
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
