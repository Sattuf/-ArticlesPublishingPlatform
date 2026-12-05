import AnalyticsDashboard from '../../components/AI/AnalyticsDashboard';
import { useTranslation } from 'react-i18next';

// Yazarın akıllı analitik sayfası

function AIAnalyticsPage() {
  const { t } = useTranslation();
  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          📊 {t('aiAnalytics.pageTitle')}
        </h1>
        <p className="text-gray-600">
          {t('aiAnalytics.pageSubtitle')}
        </p>
      </div>

      <AnalyticsDashboard />
    </div>
  );
}

export default AIAnalyticsPage;
