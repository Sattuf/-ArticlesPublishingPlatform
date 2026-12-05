// Akıllı analiz paneli: kullanıcının okuma davranışı ve platformdaki güncel eğilimler.
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import aiService from '../../services/aiService';
import { localeOf } from '../../i18n';
import './AnalyticsDashboard.css';

// Sunucu etkinlik düzeyini dilden bağımsız bir kod olarak döndürür
const ACTIVITY_STYLES = {
  veryActive: { color: '#16a34a', icon: '🚀' },
  active: { color: '#28a745', icon: '🔥' },
  moderate: { color: '#ffc107', icon: '⚡' },
  low: { color: '#dc3545', icon: '💤' },
};
const DEFAULT_ACTIVITY = { color: '#6c757d', icon: '📊' };

const AnalyticsDashboard = () => {
  const { t, i18n } = useTranslation();
  const [behavior, setBehavior] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('behavior');

  useEffect(() => {
    // Davranış verisi yoksa eğilimler sekmesine geç
    if (!behavior && activeTab === 'behavior') {
      setActiveTab('trends');
    }
  }, [behavior, activeTab]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Eğilimler herkese açıktır
      const trendsData = await aiService.predictTrends(7);
      setTrends(trendsData);

      // Kullanıcı davranışı oturum gerektirir
      try {
        const behaviorData = await aiService.getUserBehavior();
        setBehavior(behaviorData);
      } catch {
        // Giriş yapılmamış: davranış verisini atla
        setBehavior(null);
      }
    } catch (err) {
      setError(t('aiDash.loadError'));
      console.error('Error loading analytics:', err);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const activityStyle = (level) => ACTIVITY_STYLES[level] || DEFAULT_ACTIVITY;

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="spinner-large"></div>
        <p>{t('aiDash.loading')}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <span className="error-icon">⚠️</span>
        <p>{error}</p>
        <button onClick={loadAnalytics} className="retry-btn">
          {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="analytics-dashboard">
      <div className="dashboard-header">
        <h2>📊 {t('aiDash.title')}</h2>
        <p className="dashboard-subtitle">
          {t('aiDash.subtitle')}
        </p>
      </div>

      <div className="analytics-tabs">
        {behavior && (
          <button
            className={`tab ${activeTab === 'behavior' ? 'active' : ''}`}
            onClick={() => setActiveTab('behavior')}
          >
            👤 {t('aiDash.tabBehavior')}
          </button>
        )}
        <button
          className={`tab ${activeTab === 'trends' ? 'active' : ''}`}
          onClick={() => setActiveTab('trends')}
        >
          📈 {t('aiDash.tabTrends')}
        </button>
      </div>

      {activeTab === 'behavior' && !behavior && (
        <div className="no-trends">
          <span className="no-data-icon">🔒</span>
          <h4>{t('aiDash.loginRequired')}</h4>
          <p>{t('aiDash.loginHint')}</p>
        </div>
      )}

      {activeTab === 'behavior' && behavior && (
        <div className="behavior-section">
          <div className="activity-card">
            <div className="activity-header">
              <span className="activity-icon">
                {activityStyle(behavior.activityLevel).icon}
              </span>
              <div className="activity-info">
                <h3>{t('aiDash.activityLevel')}</h3>
                <p
                  className="activity-level"
                  style={{ color: activityStyle(behavior.activityLevel).color }}
                >
                  {t(`aiDash.levels.${behavior.activityLevel}`, { defaultValue: behavior.activityLevel })}
                </p>
              </div>
            </div>
            <div className="activity-date">
              {t('aiDash.lastActivity')}: {new Date(behavior.lastActivity).toLocaleDateString(localeOf(i18n.language))}
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📚</div>
              <div className="stat-content">
                <h4>{t('aiDash.articlesRead')}</h4>
                <p className="stat-value">{behavior.totalArticlesRead}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">❤️</div>
              <div className="stat-content">
                <h4>{t('aiDash.likes')}</h4>
                <p className="stat-value">{behavior.totalLikes}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">💬</div>
              <div className="stat-content">
                <h4>{t('aiDash.comments')}</h4>
                <p className="stat-value">{behavior.totalComments}</p>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon">⏱️</div>
              <div className="stat-content">
                <h4>{t('aiDash.avgReadingTime')}</h4>
                <p className="stat-value">
                  {t('aiDash.minutes', { count: Number(behavior.averageReadingTime.toFixed(1)) })}
                </p>
              </div>
            </div>
          </div>

          {behavior.topInterests && behavior.topInterests.length > 0 && (
            <div className="interests-section">
              <h3>🎯 {t('aiDash.interests')}</h3>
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
              <h3>✍️ {t('aiDash.favoriteAuthors')}</h3>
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
            <h3>📈 {t('aiDash.currentTrends')}</h3>
            <p className="trends-subtitle">
              {t('aiDash.trendsSubtitle')}
            </p>
          </div>

          <div className="trends-list">
            {trends.map((trend, index) => (
              <div key={index} className="trend-card">
                <div className="trend-rank">
                  <span className="rank-number">#{index + 1}</span>
                  {index === 0 && <span className="trending-badge">🔥 {t('aiDash.trending')}</span>}
                </div>

                <div className="trend-content">
                  <h4>{trend.topic}</h4>
                  <div className="trend-stats">
                    <div className="trend-stat">
                      <span className="stat-label">{t('aiDash.articles')}:</span>
                      <span className="stat-value">{trend.articleCount}</span>
                    </div>
                    <div className="trend-stat">
                      <span className="stat-label">{t('aiDash.views')}:</span>
                      <span className="stat-value">{trend.totalViews}</span>
                    </div>
                    <div className="trend-stat">
                      <span className="stat-label">{t('aiDash.engagement')}:</span>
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
          <h4>{t('aiDash.notEnough')}</h4>
          <p>{t('aiDash.notEnoughHint')}</p>
        </div>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
