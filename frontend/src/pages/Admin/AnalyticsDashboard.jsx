import { useState, useEffect, useCallback } from 'react';
import analyticsService from '../../services/analyticsService';
import StatsCard from '../../components/analytics/StatsCard';
import LineChart from '../../components/analytics/LineChart';
import { RefreshCw, Download } from 'lucide-react';
import './AnalyticsDashboard.css';

const AnalyticsDashboard = () => {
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
      setError(err.response?.data?.message || 'İstatistikler yüklenemedi');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [timeRange])

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  useEffect(() => {
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        fetchDashboardStats(true);
      }, 60000); // تحديث كل dk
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
        <p>İstatistikler yükleniyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <h2>⚠️ Hata</h2>
        <p>{error}</p>
        <button onClick={fetchDashboardStats} className="retry-btn">
          Tekrar dene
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
          <h1>📊 İstatistik paneli</h1>
          <p className="dashboard-subtitle">
            Platform performansına genel bakış
          </p>
        </div>
        <div className="dashboard-controls">
          <label className="auto-refresh-toggle">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <span>Otomatik yenile</span>
          </label>
          <button
            onClick={() => fetchDashboardStats(true)}
            disabled={refreshing}
            className="refresh-btn"
            title="Verileri yenile"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'spinning' : ''}`} />
          </button>
          <button
            onClick={handleExport}
            className="export-btn"
            title="Verileri dışa aktar"
          >
            <Download className="w-4 h-4" />
          </button>
          <select 
            value={timeRange} 
            onChange={(e) => setTimeRange(Number(e.target.value))}
            className="time-range-select"
          >
            <option value={7}>Son 7 gün</option>
            <option value={30}>Son 30 gün</option>
            <option value={90}>Son 3 ay</option>
          </select>
        </div>
      </header>

      {/* Quick Stats Summary */}
      <div className="quick-summary">
        <div className="summary-item">
          <span className="summary-label">Son güncelleme</span>
          <span className="summary-value">{new Date().toLocaleString('en-US')}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Zaman aralığı</span>
          <span className="summary-value">{timeRange} gün</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <StatsCard 
          title="Toplam kullanıcı"
          value={stats.totalUsers}
          icon="👥"
          color="#3B82F6"
        />
        <StatsCard 
          title="Aktif kullanıcılar"
          value={stats.activeUsers}
          icon="✨"
          color="#10B981"
        />
        <StatsCard 
          title="Toplam makale"
          value={stats.totalArticles}
          icon="📝"
          color="#8B5CF6"
        />
        <StatsCard 
          title="Yayımlanan makaleler"
          value={stats.publishedArticles}
          icon="✅"
          color="#10B981"
        />
        <StatsCard 
          title="Toplam görüntülenme"
          value={stats.totalViews}
          icon="👁️"
          color="#F59E0B"
        />
        <StatsCard 
          title="Toplam beğeni"
          value={stats.totalLikes}
          icon="❤️"
          color="#EF4444"
        />
        <StatsCard 
          title="Toplam yorum"
          value={stats.totalComments}
          icon="💬"
          color="#06B6D4"
        />
        <StatsCard 
          title="Etkileşim oranı"
          value={`${stats.engagementRate.toFixed(2)}%`}
          icon="📈"
          color="#8B5CF6"
        />
      </div>

      {/* Growth Charts */}
      {stats.userGrowthChart && stats.userGrowthChart.length > 0 && (
        <div className="charts-section">
          <div className="charts-grid">
            <LineChart
              data={stats.userGrowthChart}
              title="📈 Kullanıcı büyümesi"
              color="#3B82F6"
              height={250}
            />
            {stats.articleGrowthChart && stats.articleGrowthChart.length > 0 && (
              <LineChart
                data={stats.articleGrowthChart}
                title="📝 Makale büyümesi"
                color="#8B5CF6"
                height={250}
              />
            )}
          </div>
          {stats.engagementChart && stats.engagementChart.length > 0 && (
            <LineChart
              data={stats.engagementChart}
              title="💬 Günlük etkileşim (beğeni + yorum)"
              color="#10B981"
              height={250}
            />
          )}
        </div>
      )}

      {/* Article Status Distribution */}
      {stats.articleStatusDistribution && stats.articleStatusDistribution.length > 0 && (
        <div className="section">
          <h2>📊 Makale durumu dağılımı</h2>
          <div className="status-distribution">
            {stats.articleStatusDistribution.map((item, index) => (
              <div key={index} className="status-item">
                <div className="status-bar" style={{ 
                  width: `${item.percentage}%`,
                  backgroundColor: item.color 
                }}></div>
                <div className="status-info">
                  <span className="status-name">{item.name}</span>
                  <span className="status-value">{item.value} ({item.percentage.toFixed(1)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Authors */}
      {stats.topAuthors && stats.topAuthors.length > 0 && (
        <div className="section">
          <h2>🏆 En iyi yazarlar</h2>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Yazar</th>
                  <th>Makaleler</th>
                  <th>Görüntülenme</th>
                  <th>Beğeniler</th>
                  <th>Yorumlar</th>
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
                    <td>{author.totalViews.toLocaleString('en-US')}</td>
                    <td>{author.totalLikes.toLocaleString('en-US')}</td>
                    <td>{author.totalComments.toLocaleString('en-US')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Top Articles */}
      {stats.topArticles && stats.topArticles.length > 0 && (
        <div className="section">
          <h2>🔥 En çok okunan makaleler</h2>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Başlık</th>
                  <th>Yazar</th>
                  <th>Görüntülenme</th>
                  <th>Beğeniler</th>
                  <th>Yorumlar</th>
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
                    <td>{article.viewCount.toLocaleString('en-US')}</td>
                    <td>{article.likeCount.toLocaleString('en-US')}</td>
                    <td>{article.commentCount.toLocaleString('en-US')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI Insights */}
      {stats.insights && stats.insights.length > 0 && (
        <div className="section">
          <h2>💡 Akıllı öngörüler</h2>
          <div className="insights-grid">
            {stats.insights.map((insight, index) => (
              <div key={index} className="insight-card" style={{ borderLeftColor: insight.color }}>
                <div className="insight-header">
                  <span className="insight-icon">{insight.icon}</span>
                  <span className={`insight-type ${insight.type}`}>{insight.type}</span>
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
