import { Shield, Lock, Eye, Database, UserCheck, FileText, AlertCircle } from 'lucide-react'

function PrivacyPage() {
  const sections = [
    {
      icon: Shield,
      title: 'Verilerinizin korunması',
      content: 'Gizliliğinizi ve kişisel bilgilerinizin güvenliğini korumayı taahhüt ediyoruz. Verilerinizin güvenliği için güncel şifreleme ve güvenlik teknolojileri kullanıyoruz.',
    },
    {
      icon: Database,
      title: 'Topladığımız veriler',
      content: 'Şu bilgileri topluyoruz: ad, e-posta, yayımlanan makaleler, yorumlar ve deneyiminizi iyileştirmek için temel kullanım verileri.',
    },
    {
      icon: Lock,
      title: 'Verilerinizi nasıl kullanıyoruz',
      content: 'Verilerinizi hizmetlerimizi sunmak ve geliştirmek, sizinle iletişim kurmak, içeriği kişiselleştirmek ve platform güvenliğini sağlamak için kullanıyoruz. Verilerinizi üçüncü taraflara satmayız.',
    },
    {
      icon: Eye,
      title: 'Verilerinizi kimler görebilir',
      content: 'Kişisel bilgileriniz özeldir ve korunur. Diğer kullanıcılar yalnızca herkese açık bilgileri (ad, fotoğraf, makaleler) görebilir.',
    },
    {
      icon: UserCheck,
      title: 'Haklarınız',
      content: 'Verilerinize istediğiniz zaman erişme, bunları düzeltme, silme veya dışa aktarma hakkına sahipsiniz.',
    },
    {
      icon: FileText,
      title: 'Çerezler',
      content: 'Deneyiminizi iyileştirmek ve tercihlerinizi hatırlamak için çerezler kullanıyoruz. Bunları tarayıcı ayarlarından yönetebilirsiniz.',
    },
  ]

  return (
    <div className="min-h-screen bg-paper py-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
            <Shield className="text-primary-600" size={32} />
          </div>
          <h1 className="text-4xl font-bold text-ink mb-4">
            Gizlilik Politikası
          </h1>
          <p className="text-lg text-ink-soft max-w-2xl mx-auto">
            Gizliliğinize önem veriyoruz. Verilerinizin nasıl toplandığını ve kullanıldığını öğrenmek için politikamızı okuyun.
          </p>
          <p className="text-sm text-ink-soft mt-4">
            Son güncelleme: 7 Kasım 2025
          </p>
        </div>

        {/* Introduction */}
        <div className="bg-paper border-l-4 border-primary-600 rounded-xl p-6 mb-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-primary-600 flex-shrink-0 mt-1" size={24} />
            <div>
              <h3 className="font-bold text-ink mb-2">Giriş</h3>
              <p className="text-ink leading-relaxed">
                Makale Platformuna hoş geldiniz. Bu politika kişisel bilgilerinizi nasıl topladığımızı, kullandığımızı ve koruduğumuzu açıklar. 
                Platformumuzu kullanarak bu politikada açıklanan uygulamaları kabul etmiş olursunuz.
              </p>
            </div>
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-6 mb-12">
          {sections.map((section, index) => {
            const Icon = section.icon
            return (
              <div key={index} className="bg-surface rounded-2xl shadow-soft p-6 hover:shadow-medium transition-shadow duration-300">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Icon className="text-primary-600" size={24} />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-ink mb-3">
                      {section.title}
                    </h2>
                    <p className="text-ink leading-relaxed">
                      {section.content}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Additional Details */}
        <div className="bg-surface rounded-2xl shadow-soft p-8 mb-8">
          <h2 className="text-2xl font-bold text-ink mb-6">Ek ayrıntılar</h2>

          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-ink mb-3">🔒 Şifreleme ve güvenlik</h3>
              <p className="text-ink leading-relaxed">
                Cihazınız ile sunucularımız arasındaki tüm veriler HTTPS ile şifrelenir. 
                Giriş Google hesabınızla yapılır, bu yüzden şifrenizi saklamayız.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-ink mb-3">📧 Sizinle iletişim</h3>
              <p className="text-ink leading-relaxed">
                Platformdaki etkinliğiniz veya önemli güncellemeler hakkında size e-posta gönderebiliriz. 
                Bu bildirimleri almak istemiyorsanız bize yazabilirsiniz.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-ink mb-3">🌐 Veri paylaşımı</h3>
              <p className="text-ink leading-relaxed">
                Kişisel bilgilerinizi yalnızca şu durumlarda üçüncü taraflarla paylaşırız:
              </p>
              <ul className="list-disc list-inside text-ink mt-2 space-y-1 ml-4">
                <li>Açık onayınızla</li>
                <li>Yasalara ve düzenlemelere uymak için</li>
                <li>Haklarımızı ve kullanıcıların güvenliğini korumak için</li>
                <li>Platformu işletmemize yardım eden hizmet sağlayıcılarla (gizlilik sözleşmeleri kapsamında)</li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-bold text-ink mb-3">👶 Çocukların gizliliği</h3>
              <p className="text-ink leading-relaxed">
                Platformumuz 13 yaşından küçük çocuklara yönelik değildir. Çocuklardan bilerek kişisel bilgi toplamayız. 
                Bir çocuğun kişisel bilgi verdiğini fark edersek bu bilgileri hemen sileriz.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-ink mb-3">🔄 Politika güncellemeleri</h3>
              <p className="text-ink leading-relaxed">
                Bu politikayı zaman zaman güncelleyebiliriz. Önemli değişiklikleri e-posta veya platform bildirimiyle duyururuz. 
                Güncellemelerden sonra platformu kullanmaya devam etmeniz, güncel politikayı kabul ettiğiniz anlamına gelir.
              </p>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-cobalt rounded-2xl p-8 text-white text-center">
          <h2 className="text-2xl font-bold mb-4">Sorularınız mı var?</h2>
          <p className="text-white/90 mb-6 max-w-2xl mx-auto">
            Gizlilik politikası veya verilerinizi nasıl işlediğimiz hakkında sorularınız varsa 
            bize ulaşabilirsiniz.
          </p>
          <a
            href="mailto:sattufmuhammedhayr@gmail.com"
            className="inline-flex items-center gap-2 bg-surface text-primary-600 hover:bg-paper font-semibold px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200"
          >
            <FileText size={20} />
            <span>Bize ulaşın</span>
          </a>
        </div>

        {/* Footer Note */}
        <div className="text-center mt-8 text-sm text-ink-soft">
          <p>
            Bu politikayı okuyup platformu kullanarak yukarıdaki tüm koşulları kabul etmiş olursunuz.
          </p>
        </div>
      </div>
    </div>
  )
}

export default PrivacyPage
