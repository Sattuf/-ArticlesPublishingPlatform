// Yönetici istatistik paneli: kullanıcı/makale sayıları, büyüme grafikleri, en iyi yazarlar ve akıllı öneriler.
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { localeOf } from '../../i18n';
import analyticsService from '../../services/analyticsService';
import StatsCard from '../../components/analytics/StatsCard';
import LineChart from '../../components/analytics/LineChart';
import { RefreshCw, Download } from 'lucide-react';
import './AnalyticsDashboard.css';

const AnalyticsDashboard = () => {
  const { t, i18n } = useTranslation();
  const locale = localeOf(i18n.language);
  const fmt = (n) => (n ?? 0).toLocaleString(locale);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState(30);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const fetchDashboardStats = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      const data = await analyticsService.getDashboardStats(timeRange);
      setStats(data);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError(err.response?.data?.message || t('adminStats.loadFailed'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [timeRange, t])

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  useEffect(() => {
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchDashboardStats(true);
      }, 60000); // Her dakika yenile
    }
    return () => clearInterval(interval);
  }, [autoRefresh, fetchDashboardStats]);

  const handleExport = () => {
    if (!stats) return;

    const dataStr = JSON.stringify(stats, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="spinner"></div>
        <p>{t('adminStats.loading')}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <h2>⚠️ {t('common.error')}</h2>
        <p>{error}</p>
        <button onClick={() => fetchDashboardStats()} className="retry-btn">
          {t('common.retry')}
        </button>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  return (
    <div className="analytics-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>📊 {t('adminStats.title')}</h1>
          <p className="dashboard-subtitle">
            {t('adminStats.subtitle')}
          </p>
        </div>
        <div className="dashboard-controls">
          <label className="auto-refresh-toggle">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <span>{t('adminStats.autoRefresh')}</span>
          </label>
          <button
            onClick={() => fetchDashboardStats(true)}
            disabled={refreshing}
            className="refresh-btn"
            title={t('adminStats.refresh')}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'spinning' : ''}`} />
          </button>
          <button
            onClick={handleExport}
            className="export-btn"
            title={t('adminStats.export')}
          >
            <Download className="w-4 h-4" />
          </button>
          <select 
            value={timeRange} 
            onChange={(e) => setTimeRange(Number(e.target.value))}
            className="time-range-select"
          >
            <option value={7}>{t('adminStats.last7')}</option>
            <option value={30}>{t('adminStats.last30')}</option>
            <option value={90}>{t('adminStats.last90')}</option>
          </select>
        </div>
      </header>

      {/* Kısa özet */}
      <div className="quick-summary">
        <div className="summary-item">
          <span className="summary-label">{t('adminStats.lastUpdate')}</span>
          <span className="summary-value">{new Date().toLocaleString(locale)}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">{t('adminStats.period')}</span>
          <span className="summary-value">{t('adminStats.days', { count: timeRange })}</span>
        </div>
      </div>

      {/* İstatistik kartları */}
      <div className="stats-grid">
        <StatsCard 
          title={t('adminStats.totalUsers')}
          value={stats.totalUsers}
          icon="👥"
          color="#3B82F6"
        />
        <StatsCard 
          title={t('adminStats.activeUsers')}
          value={stats.activeUsers}
          icon="✨"
          color="#10B981"
        />
        <StatsCard 
          title={t('adminStats.totalArticles')}
          value={stats.totalArticles}
          icon="📝"
          color="#8B5CF6"
        />
        <StatsCard 
          title={t('adminStats.publishedArticles')}
          value={stats.publishedArticles}
          icon="✅"
          color="#10B981"
        />
        <StatsCard 
          title={t('adminStats.totalViews')}
          value={stats.totalViews}
          icon="👁️"
          color="#F59E0B"
        />
        <StatsCard 
          title={t('adminStats.totalLikes')}
          value={stats.totalLikes}
          icon="❤️"
          color="#EF4444"
        />
        <StatsCard 
          title={t('adminStats.totalComments')}
          value={stats.totalComments}
          icon="💬"
          color="#06B6D4"
        />
        <StatsCard 
          title={t('adminStats.engagementRate')}
          value={`${stats.engagementRate.toFixed(2)}%`}
          icon="📈"
          color="#8B5CF6"
        />
      </div>

      {/* Büyüme grafikleri */}
      {stats.userGrowthChart && stats.userGrowthChart.length > 0 && (
        <div className="charts-section">
          <div className="charts-grid">
            <LineChart
              data={stats.userGrowthChart}
              title={`📈 ${t('adminStats.userGrowth')}`}
              color="#3B82F6"
              height={250}
            />
            {stats.articleGrowthChart && stats.articleGrowthChart.length > 0 && (
              <LineChart
                data={stats.articleGrowthChart}
                title={`📝 ${t('adminStats.articleGrowth')}`}
                color="#8B5CF6"
                height={250}
              />
            )}
          </div>
          {stats.engagementChart && stats.engagementChart.length > 0 && (
            <LineChart
              data={stats.engagementChart}
              title={`💬 ${t('adminStats.dailyEngagement')}`}
              color="#10B981"
              height={250}
            />
          )}
        </div>
      )}

      {/* Makale durum dağılımı */}
      {stats.articleStatusDistribution && stats.articleStatusDistribution.length > 0 && (
        <div className="section">
          <h2>📊 {t('adminStats.statusDistribution')}</h2>
          <div className="status-distribution">
            {stats.articleStatusDistribution.map((item, index) => (
              <div key={index} className="status-item">
                <div className="status-bar" style={{ 
                  width: `${item.percentage}%`,
                  backgroundColor: item.color 
                }}></div>
                <div className="status-info">
                  <span className="status-name">{item.status !== undefined ? t(`status.${item.status}`, { defaultValue: item.name }) : item.name}</span>
                  <span className="status-value">{item.value} ({item.percentage.toFixed(1)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* En iyi yazarlar */}
      {stats.topAuthors && stats.topAuthors.length > 0 && (
        <div className="section">
          <h2>🏆 {t('adminStats.topAuthors')}</h2>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('common.author')}</th>
                  <th>{t('adminStats.articles')}</th>
                  <th>{t('adminStats.views')}</th>
                  <th>{t('adminStats.likes')}</th>
                  <th>{t('adminStats.comments')}</th>
                </tr>
              </thead>
              <tbody>
                {stats.topAuthors.map((author, index) => (
                  <tr key={author.authorId}>
                    <td>
                      <div className="author-cell">
                        <span className="rank">#{index + 1}</span>
                        <span className="author-name">{author.authorName}</span>
                      </div>
                    </td>
                    <td>{author.articleCount}</td>
                    <td>{fmt(author.totalViews)}</td>
                    <td>{fmt(author.totalLikes)}</td>
                    <td>{fmt(author.totalComments)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* En çok görüntülenen makaleler */}
      {stats.topArticles && stats.topArticles.length > 0 && (
        <div className="section">
          <h2>🔥 {t('adminStats.topArticles')}</h2>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('adminStats.titleCol')}</th>
                  <th>{t('common.author')}</th>
                  <th>{t('adminStats.views')}</th>
                  <th>{t('adminStats.likes')}</th>
                  <th>{t('adminStats.comments')}</th>
                </tr>
              </thead>
              <tbody>
                {stats.topArticles.map((article, index) => (
                  <tr key={article.articleId}>
                    <td>
                      <div className="article-cell">
                        <span className="rank">#{index + 1}</span>
                        <span className="article-title">{article.title}</span>
                      </div>
                    </td>
                    <td>{article.authorName}</td>
                    <td>{fmt(article.viewCount)}</td>
                    <td>{fmt(article.likeCount)}</td>
                    <td>{fmt(article.commentCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Akıllı öneriler */}
      {stats.insights && stats.insights.length > 0 && (
        <div className="section">
          <h2>💡 {t('adminStats.insights')}</h2>
          <div className="insights-grid">
            {stats.insights.map((insight, index) => (
              <div key={index} className="insight-card" style={{ borderInlineStartColor: insight.color }}>
                <div className="insight-header">
                  <span className="insight-icon">{insight.icon}</span>
                  <span className={`insight-type ${insight.type}`}>{t(`adminStats.insightTypes.${insight.type}`, { defaultValue: insight.type })}</span>
                </div>
                <h3 className="insight-title">{insight.title}</h3>
                <p className="insight-description">{insight.description}</p>
                {insight.actionItems && insight.actionItems.length > 0 && (
                  <ul className="insight-actions">
                    {insight.actionItems.map((action, i) => (
                      <li key={i}>{action}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
