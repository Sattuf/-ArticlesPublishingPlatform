import { useNavigate } from 'react-router-dom';
import ArticleAITools from '../../components/AI/ArticleAITools';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

// Yapay zekâ araçları sayfası: yayınlanmış makaleyi özetleme ve yeni makale taslağı oluşturma

function AIToolsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Üretilen içeriği düzenleyiciye taşır; düzenleyici açılırken bu içerikle başlar
  const handleContentGenerated = ({ title, content, tags }) => {
    toast.success(t('aiTools.movedToEditor'));
    navigate('/dashboard/editor', { state: { prefill: { title, content, tags } } });
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          🤖 {t('aiTools.pageTitle')}
        </h1>
        <p className="text-gray-600">
          {t('aiTools.pageSubtitle')}
        </p>
      </div>

      <ArticleAITools onContentGenerated={handleContentGenerated} />

      <div className="mt-8 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-3">💡 {t('aiTools.tipsTitle')}</h3>
        <ul className="space-y-2 text-gray-700">
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>{t('aiTools.tip1Title')}</strong> {t('aiTools.tip1')}</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>{t('aiTools.tip2Title')}</strong> {t('aiTools.tip2')}</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>{t('aiTools.tip3Title')}</strong> {t('aiTools.tip3')}</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>{t('aiTools.tip4Title')}</strong> {t('aiTools.tip4')}</span>
          </li>
        </ul>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg p-6 shadow-md border-t-4 border-purple-500">
          <div className="text-3xl mb-2">📝</div>
          <h4 className="font-bold text-gray-800 mb-1">{t('aiTools.f1Title')}</h4>
          <p className="text-sm text-gray-600">{t('aiTools.f1')}</p>
        </div>
        <div className="bg-white rounded-lg p-6 shadow-md border-t-4 border-blue-500">
          <div className="text-3xl mb-2">✨</div>
          <h4 className="font-bold text-gray-800 mb-1">{t('aiTools.f2Title')}</h4>
          <p className="text-sm text-gray-600">{t('aiTools.f2')}</p>
        </div>
        <div className="bg-white rounded-lg p-6 shadow-md border-t-4 border-green-500">
          <div className="text-3xl mb-2">🎯</div>
          <h4 className="font-bold text-gray-800 mb-1">{t('aiTools.f3Title')}</h4>
          <p className="text-sm text-gray-600">{t('aiTools.f3')}</p>
        </div>
      </div>
    </div>
  );
}

export default AIToolsPage;
