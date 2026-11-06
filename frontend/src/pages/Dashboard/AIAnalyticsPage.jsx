import AnalyticsDashboard from '../../components/AI/AnalyticsDashboard';

function AIAnalyticsPage() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-ink mb-2">
          📊 Akıllı analizler
        </h1>
        <p className="text-ink-soft">
          Davranışlarınızın ve platformdaki eğilimlerin yapay zekâ ile kapsamlı analizi
        </p>
      </div>

      <AnalyticsDashboard />
    </div>
  );
}

export default AIAnalyticsPage;
