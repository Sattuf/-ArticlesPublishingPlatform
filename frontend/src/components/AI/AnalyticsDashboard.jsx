import { useState, useEffect } from 'react';
import aiService from '../../services/aiService';
import './AnalyticsDashboard.css';

const AnalyticsDashboard = () => {
  const [behavior, setBehavior] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('behavior');

  useEffect(() => {
    loadAnalytics();
  }, []);

  useEffect(() => {
    // Switch to trends tab if no behavior data
    if (!behavior && activeTab === 'behavior') {
      setActiveTab('trends');
    }
  }, [behavior, activeTab]);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);

    try {
      // Load trends (public)
      const trendsData = await aiService.predictTrends(7);
      setTrends(trendsData);

      // Try to load user behavior (requires auth)
      try {
        const behaviorData = await aiService.getUserBehavior();
        setBehavior(behaviorData);
      } catch (authErr) {
        // User not authenticated, skip behavior data
        setBehavior(null);
      }
    } catch (err) {
      setError('Analizler yüklenirken hata oluştu');
      console.error('Error loading analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const getActivityLevelColor = (level) => {
    switch (level) {
      case 'Aktif':
        return '#28a745';
      case 'Orta':
        return '#ffc107';
      case 'Pasif':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const getActivityLevelIcon = (level) => {
    switch (level) {
      case 'Aktif':
        return '🔥';
      case 'Orta':
        return '⚡';
      case 'Pasif':
        return '💤';
      default:
        return '📊';
    }
  };

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="spinner-large"></div>
        <p>Analizler yükleniyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <span className="error-icon">⚠️</span>
        <p>{error}</p>
        <button onClick={loadAnalytics} className="retry-btn">
          Tekrar dene
        </button>
      </div>
    );
  }

  return (
    <div className="analytics-dashboard">
      <div className="dashboard-header">
        <h2>📊 Akıllı analiz paneli</h2>
        <p className="dashboard-subtitle">
          Davranışlarınızın ve platformdaki eğilimlerin kapsamlı analizi
        </p>
      </div>

      <div className="analytics-tabs">
        {behavior && (
          <button
            className={`tab ${activeTab === 'behavior' ? 'active' : ''}`}
            onClick={() => setActiveTab('behavior')}
          >
            👤 Kullanıcı davranışı
          </button>
        )}
        <button
          className={`tab ${activeTab === 'trends' ? 'active' : ''}`}
          onClick={() => setActiveTab('trends')}
        >
          📈 Eğilimler
        </button>
      </div>

      {activeTab === 'behavior' && !behavior && (
        <div className="no-trends">
          <span className="no-data-icon">🔒</span>
          <h4>Giriş gerekli</h4>
          <p>Kişisel analizinizi görmek için giriş yapın</p>
        </div>
      )}

      {activeTab === 'behavior' && behavior && (
        <div className="behavior-section">
          <div className="activity-card">
            <div className="activity-header">
              <span className="activity-icon">
                {getActivityLevelIcon(behavior.activityLevel)}
              </span>
              <div className="activity-info">
                <h3>Etkinlik düzeyi</h3>
                <p
                  className="activity-level"
                  style={{ color: getActivityLevelColor(behavior.activityLevel) }}
                >
                  {behavior.activityLevel}
                </p>
              </div>
            </div>
            <div className="activity-date">
              Son etkinlik: {new Date(behavior.lastActivity).toLocaleDateString('tr-TR')}
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📚</div>
              <div className="stat-content">
                <h4>Okunan makaleler</h4>
                <p className="stat-value">{behavior.totalArticlesRead}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">❤️</div>
              <div className="stat-content">
                <h4>Beğeniler</h4>
                <p className="stat-value">{behavior.totalLikes}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">💬</div>
              <div className="stat-content">
                <h4>Yorumlar</h4>
                <p className="stat-value">{behavior.totalComments}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">⏱️</div>
              <div className="stat-content">
                <h4>Ortalama okuma süresi</h4>
                <p className="stat-value">
                  {behavior.averageReadingTime.toFixed(1)} dk
                </p>
              </div>
            </div>
          </div>

          {behavior.topInterests && behavior.topInterests.length > 0 && (
            <div className="interests-section">
              <h3>🎯 Ana ilgi alanlarınız</h3>
              <div className="interests-tags">
                {behavior.topInterests.map((interest, index) => (
                  <span key={index} className="interest-tag">
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}

          {behavior.favoriteAuthors && behavior.favoriteAuthors.length > 0 && (
            <div className="authors-section">
              <h3>✍️ Favori yazarlar</h3>
              <div className="authors-list">
                {behavior.favoriteAuthors.map((author, index) => (
                  <div key={index} className="author-item">
                    <span className="author-rank">#{index + 1}</span>
                    <span className="author-name">{author}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'trends' && trends.length > 0 && (
        <div className="trends-section">
          <div className="trends-header">
            <h3>📈 Güncel eğilimler</h3>
            <p className="trends-subtitle">
              Son 7 günün en popüler konuları
            </p>
          </div>

          <div className="trends-list">
            {trends.map((trend, index) => (
              <div key={index} className="trend-card">
                <div className="trend-rank">
                  <span className="rank-number">#{index + 1}</span>
                  {index === 0 && <span className="trending-badge">🔥 Popüler</span>}
                </div>

                <div className="trend-content">
                  <h4>{trend.topic}</h4>
                  <div className="trend-stats">
                    <div className="trend-stat">
                      <span className="stat-label">Makaleler:</span>
                      <span className="stat-value">{trend.articleCount}</span>
                    </div>
                    <div className="trend-stat">
                      <span className="stat-label">Görüntülenme:</span>
                      <span className="stat-value">{trend.totalViews}</span>
                    </div>
                    <div className="trend-stat">
                      <span className="stat-label">Etkileşim:</span>
                      <span className="stat-value">{trend.engagementRate}%</span>
                    </div>
                  </div>

                  {trend.growthRate && (
                    <div className="growth-indicator">
                      <span className={`growth-badge ${trend.growthRate > 0 ? 'positive' : 'negative'}`}>
                        {trend.growthRate > 0 ? '📈' : '📉'}
                        {Math.abs(trend.growthRate).toFixed(1)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'trends' && trends.length === 0 && (
        <div className="no-trends">
          <span className="no-data-icon">📊</span>
          <h4>Yeterli veri yok</h4>
          <p>Daha fazla veri oluştuğunda eğilimler burada görünecek</p>
        </div>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
