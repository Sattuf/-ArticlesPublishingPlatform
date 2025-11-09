import { Shield, Lock, Eye, Database, UserCheck, FileText, AlertCircle } from 'lucide-react'

function PrivacyPage() {
  const sections = [
    {
      icon: Shield,
      title: 'حماية بياناتك',
      content: 'نحن ملتزمون بحماية خصوصيتك وأمان معلوماتك الشخصية. نستخدم أحدث تقنيات التشفير والأمان لضمان سلامة بياناتك.',
    },
    {
      icon: Database,
      title: 'البيانات التي نجمعها',
      content: 'نقوم بجمع المعلومات التالية: الاسم، البريد الإلكتروني، المقالات المنشورة، التعليقات، وبيانات الاستخدام الأساسية لتحسين تجربتك.',
    },
    {
      icon: Lock,
      title: 'كيف نستخدم بياناتك',
      content: 'نستخدم بياناتك لتوفير وتحسين خدماتنا، التواصل معك، تخصيص المحتوى، وضمان أمان المنصة. لن نبيع بياناتك لأطراف ثالثة.',
    },
    {
      icon: Eye,
      title: 'من يمكنه رؤية بياناتك',
      content: 'معلوماتك الشخصية خاصة ومحمية. المعلومات العامة فقط (الاسم، الصورة، المقالات) تكون مرئية للمستخدمين الآخرين.',
    },
    {
      icon: UserCheck,
      title: 'حقوقك',
      content: 'لديك الحق في الوصول إلى بياناتك، تعديلها، حذفها، أو تصديرها في أي وقت. يمكنك أيضاً إلغاء الاشتراك من الإشعارات.',
    },
    {
      icon: FileText,
      title: 'ملفات تعريف الارتباط (Cookies)',
      content: 'نستخدم ملفات تعريف الارتباط لتحسين تجربتك وتذكر تفضيلاتك. يمكنك التحكم في هذه الملفات من إعدادات المتصفح.',
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
            <Shield className="text-primary-600" size={32} />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            سياسة الخصوصية
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            نحن نهتم بخصوصيتك ونلتزم بحماية معلوماتك الشخصية. اقرأ سياستنا لفهم كيفية جمع واستخدام بياناتك.
          </p>
          <p className="text-sm text-gray-500 mt-4">
            آخر تحديث: 7 نوفمبر 2025
          </p>
        </div>

        {/* Introduction */}
        <div className="bg-primary-50 border-r-4 border-primary-600 rounded-xl p-6 mb-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-primary-600 flex-shrink-0 mt-1" size={24} />
            <div>
              <h3 className="font-bold text-gray-900 mb-2">مقدمة</h3>
              <p className="text-gray-700 leading-relaxed">
                مرحباً بك في منصة المقالات. هذه السياسة توضح كيفية جمعنا، استخدامنا، وحمايتنا لمعلوماتك الشخصية. 
                باستخدامك لمنصتنا، فإنك توافق على الممارسات الموضحة في هذه السياسة.
              </p>
            </div>
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-6 mb-12">
          {sections.map((section, index) => {
            const Icon = section.icon
            return (
              <div key={index} className="bg-white rounded-2xl shadow-soft p-6 hover:shadow-medium transition-shadow duration-300">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Icon className="text-primary-600" size={24} />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900 mb-3">
                      {section.title}
                    </h2>
                    <p className="text-gray-700 leading-relaxed">
                      {section.content}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Additional Details */}
        <div className="bg-white rounded-2xl shadow-soft p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">تفاصيل إضافية</h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">🔒 التشفير والأمان</h3>
              <p className="text-gray-700 leading-relaxed">
                نستخدم بروتوكول HTTPS لتشفير جميع البيانات المنقولة بين جهازك وخوادمنا. 
                كلمات المرور يتم تشفيرها باستخدام خوارزميات قوية ولا يمكن لأي شخص (بما في ذلك فريقنا) الوصول إليها.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">📧 التواصل معك</h3>
              <p className="text-gray-700 leading-relaxed">
                قد نرسل لك إشعارات عبر البريد الإلكتروني حول نشاطك على المنصة، تحديثات مهمة، أو محتوى قد يهمك. 
                يمكنك إلغاء الاشتراك من هذه الإشعارات في أي وقت من إعدادات حسابك.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">🌐 مشاركة البيانات</h3>
              <p className="text-gray-700 leading-relaxed">
                لن نشارك معلوماتك الشخصية مع أطراف ثالثة إلا في الحالات التالية:
              </p>
              <ul className="list-disc list-inside text-gray-700 mt-2 space-y-1 mr-4">
                <li>بموافقتك الصريحة</li>
                <li>للامتثال للقوانين والأنظمة</li>
                <li>لحماية حقوقنا وسلامة المستخدمين</li>
                <li>مع مزودي الخدمات الذين يساعدوننا في تشغيل المنصة (بموجب اتفاقيات سرية)</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">👶 خصوصية الأطفال</h3>
              <p className="text-gray-700 leading-relaxed">
                منصتنا غير موجهة للأطفال دون سن 13 عاماً. لا نجمع عن قصد معلومات شخصية من الأطفال. 
                إذا اكتشفنا أن طفلاً قدم معلومات شخصية، سنحذفها فوراً.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">🔄 تحديثات السياسة</h3>
              <p className="text-gray-700 leading-relaxed">
                قد نقوم بتحديث هذه السياسة من وقت لآخر. سنخطرك بأي تغييرات جوهرية عبر البريد الإلكتروني أو إشعار على المنصة. 
                استمرارك في استخدام المنصة بعد التحديثات يعني موافقتك على السياسة المحدثة.
              </p>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-gradient-to-br from-primary-600 to-accent-600 rounded-2xl p-8 text-white text-center">
          <h2 className="text-2xl font-bold mb-4">هل لديك أسئلة؟</h2>
          <p className="text-white/90 mb-6 max-w-2xl mx-auto">
            إذا كان لديك أي أسئلة أو استفسارات حول سياسة الخصوصية أو كيفية تعاملنا مع بياناتك، 
            لا تتردد في التواصل معنا.
          </p>
          <a
            href="mailto:privacy@articles-platform.com"
            className="inline-flex items-center gap-2 bg-white text-primary-600 hover:bg-gray-50 font-semibold px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200"
          >
            <FileText size={20} />
            <span>تواصل معنا</span>
          </a>
        </div>

        {/* Footer Note */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>
            بقراءتك لهذه السياسة واستخدامك للمنصة، فإنك توافق على جميع البنود والشروط المذكورة أعلاه.
          </p>
        </div>
      </div>
    </div>
  )
}

export default PrivacyPage
