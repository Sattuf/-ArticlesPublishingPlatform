import { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { logout, updateUser } from '../store/slices/authSlice'
import { User, Mail, LogOut, Save, Camera, PenTool, Upload, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

function ProfilePage() {
  const { user } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const fileInputRef = useRef(null)
  const [userProfile, setUserProfile] = useState(null)

  // Check if user is a new author (promoted within last 12 hours)
  const isNewAuthor = userProfile?.promotedToAuthorAt &&
    (new Date() - new Date(userProfile.promotedToAuthorAt)) < 12 * 60 * 60 * 1000

  useEffect(() => {
    fetchUserProfile()
  }, [])

  const fetchUserProfile = async () => {
    try {
      const response = await api.get('/user/profile')
      setUserProfile(response.data)
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }

  // Profile form
  const [profileData, setProfileData] = useState({
    displayName: user?.displayName || '',
    email: user?.email || '',
    bio: user?.bio || '',
  })

  const handleProfileUpdate = async (e) => {
    e.preventDefault()

    try {
      const response = await api.put('/user/profile', {
        displayName: profileData.displayName,
        bio: profileData.bio
      })

      const updatedProfile = response.data

      // Update Redux store
      dispatch(updateUser({
        ...user,
        displayName: updatedProfile.displayName,
        bio: updatedProfile.bio
      }))

      toast.success('تم تحديث الملف الشخصي بنجاح')
    } catch (error) {
      console.error('Error updating profile:', error)
      toast.error(error.response?.data?.message || 'حدث خطأ أثناء تحديث الملف الشخصي')
    }
  }

  const handleLogout = () => {
    dispatch(logout())
    navigate('/')
    toast.success('تم تسجيل الخروج بنجاح')
  }

  const handleProfilePictureClick = () => {
    fileInputRef.current?.click()
  }

  const handleProfilePictureChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('يرجى اختيار صورة فقط')
      return
    }

    // Validate file size (2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('حجم الصورة يجب أن لا يتجاوز 2MB')
      return
    }

    setIsUploadingImage(true)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await api.post('/uploads/profile-picture', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      const { url } = response.data

      // Update user in Redux store
      dispatch(updateUser({ ...user, profilePictureUrl: url }))

      toast.success('تم تحديث الصورة الشخصية بنجاح')
    } catch (error) {
      console.error('Error uploading profile picture:', error)
      toast.error(error.response?.data?.message || 'حدث خطأ أثناء رفع الصورة')
    } finally {
      setIsUploadingImage(false)
    }
  }

  return (
    <div className="min-h-screen bg-white py-10">
      <div className="max-w-5xl mx-auto px-4 md:px-6">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-soft p-6 md:p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-8">
            {/* Avatar */}
            <div className="relative">
              {user?.profilePictureUrl ? (
                <img
                  src={user.profilePictureUrl}
                  alt={user.displayName}
                  className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="w-24 h-24 bg-primary-600 rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                  {user?.displayName?.charAt(0)}
                </div>
              )}
              <button
                onClick={handleProfilePictureClick}
                disabled={isUploadingImage}
                className="absolute bottom-0 right-0 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-primary-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="تغيير الصورة الشخصية"
              >
                {isUploadingImage ? (
                  <Upload size={16} className="text-primary-600 animate-pulse" />
                ) : (
                  <Camera size={16} className="text-gray-600" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleProfilePictureChange}
                className="hidden"
              />
            </div>

            {/* User Info */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">
                  {user?.displayName}
                </h1>
                {isNewAuthor && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold rounded-full shadow-lg animate-pulse">
                    <Sparkles size={12} />
                    <span>كاتب جديد</span>
                  </span>
                )}
              </div>
              <p className="text-gray-600 mb-3">{user?.email}</p>
              <span className="inline-block px-3 py-1 bg-primary-50 text-primary-700 text-sm font-semibold rounded-full">
                {user?.role === 'Admin' ? 'مدير' : user?.role === 'Author' ? 'كاتب' : 'قارئ'}
              </span>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2.5 text-danger-600 hover:bg-danger-50 rounded-xl transition-colors"
            >
              <LogOut size={20} />
              <span className="font-medium">تسجيل خروج</span>
            </button>
          </div>
        </div>

        {/* New Author Congratulations Banner */}
        {isNewAuthor && (
          <div className="bg-gradient-to-r from-yellow-400 via-orange-500 to-pink-500 rounded-2xl p-6 md:p-8 shadow-lg mb-8 animate-fade-in">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="flex-shrink-0">
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                  <Sparkles className="text-white" size={32} />
                </div>
              </div>
              <div className="flex-1 text-center sm:text-right text-white">
                <h3 className="text-2xl md:text-3xl font-bold mb-2">
                  🎉 مبروك! أصبحت كاتباً
                </h3>
                <p className="text-white/95 text-base md:text-lg">
                  نتمنى لك رحلة ممتعة في عالم الكتابة والنشر. ابدأ بمشاركة معرفتك مع الآلاف من القراء!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Become Author Banner - Only for Readers */}
        {user?.role === 'Reader' && (
          <div className="bg-primary-600 rounded-2xl p-6 md:p-7 shadow-soft mb-8">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              {/* Icon */}
              <div className="flex-shrink-0">
                <div className="w-16 h-16 bg-white/15 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                  <PenTool className="text-white" size={28} />
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 text-center sm:text-right text-white">
                <h3 className="text-xl md:text-2xl font-bold mb-2">
                  هل ترغب في أن تصبح كاتباً؟
                </h3>
                <p className="text-white/90 text-sm">
                  قدّم طلبك للإدارة وابدأ في مشاركة معرفتك مع الآلاف من القراء
                </p>
              </div>

              {/* Button */}
              <div className="flex-shrink-0">
                <a
                  href="mailto:sattufmuhammedhayr@gmail.com?subject=طلب الترقية إلى كاتب&body=مرحباً،%0D%0A%0D%0Aأرغب في التقدم بطلب للترقية من قارئ إلى كاتب.%0D%0A%0D%0Aالاسم: [اسمك]%0D%0Aالبريد الإلكتروني: [بريدك]%0D%0A%0D%0Aنبذة عني:%0D%0A[اكتب نبذة مختصرة عنك وعن اهتماماتك في الكتابة]%0D%0A%0D%0Aالمواضيع التي أرغب في الكتابة عنها:%0D%0A[اذكر المواضيع]%0D%0A%0D%0Aشكراً لكم"
                  className="inline-flex items-center gap-2 bg-white text-primary-600 hover:bg-gray-50 font-semibold px-6 py-3 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                >
                  <Mail size={20} />
                  <span>تقديم الطلب</span>
                </a>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-soft overflow-hidden">
          <div className="p-6">
              <form onSubmit={handleProfileUpdate} className="space-y-6">
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                    <User size={18} />
                    الاسم الكامل
                  </label>
                  <input
                    type="text"
                    value={profileData.displayName}
                    onChange={(e) => setProfileData({ ...profileData, displayName: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                    <Mail size={18} />
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                    required
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                    <PenTool size={18} />
                    نبذة عنك
                  </label>
                  <textarea
                    value={profileData.bio}
                    onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                    rows={4}
                    maxLength={500}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all resize-none"
                    placeholder="اكتب نبذة مختصرة عنك... (حد أقصى 500 حرف)"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-sm text-gray-500">
                      ستظهر هذه النبذة في صفحات مقالاتك
                    </p>
                    <span className="text-sm text-gray-400">
                      {profileData.bio?.length || 0} / 500
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-6 py-3 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                >
                  <Save size={20} />
                  <span>حفظ التغييرات</span>
                </button>
              </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProfilePage
