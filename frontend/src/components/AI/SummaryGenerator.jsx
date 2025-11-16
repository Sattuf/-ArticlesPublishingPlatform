import React, { useState } from 'react';
import aiService from '../../services/aiService';
import './SummaryGenerator.css';

const SummaryGenerator = ({ content, onSummaryGenerated }) => {
  const [summary, setSummary] = useState(null);
  const [keyPoints, setKeyPoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('summary');

  const handleGenerateSummary = async (maxSentences) => {
    if (!content || content.trim().length < 100) {
      setError('المحتوى قصير جداً. يجب أن يكون على الأقل 100 حرف.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await aiService.generateAutoSummary(content, maxSentences);
      setSummary(result);
      if (onSummaryGenerated) {
        onSummaryGenerated(result.summary);
      }
    } catch (err) {
      setError('حدث خطأ أثناء توليد الملخص. حاول مرة أخرى.');
      console.error('Error generating summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExtractKeyPoints = async () => {
    if (!content || content.trim().length < 100) {
      setError('المحتوى قصير جداً. يجب أن يكون على الأقل 100 حرف.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const points = await aiService.extractKeyPoints(content, 5);
      setKeyPoints(points);
    } catch (err) {
      setError('حدث خطأ أثناء استخراج النقاط الرئيسية.');
      console.error('Error extracting key points:', err);
    } finally {
      setLoading(false);
    }
  };

  const getSummaryTypeLabel = (type) => {
    switch (type) {
      case 'قصير': return '📄';
      case 'متوسط': return '📃';
      case 'طويل': return '📋';
      default: return '📝';
    }
  };

  return (
    <div className="summary-generator">
      <div className="summary-header">
        <h3>📝 التلخيص التلقائي</h3>
        <p className="summary-description">
          احصل على ملخص ذكي لمقالك باستخدام خوارزمية TextRank
        </p>
      </div>

      <div className="summary-tabs">
        <button
          className={`tab ${activeTab === 'summary' ? 'active' : ''}`}
          onClick={() => setActiveTab('summary')}
        >
          📄 الملخص
        </button>
        <button
          className={`tab ${activeTab === 'keypoints' ? 'active' : ''}`}
          onClick={() => setActiveTab('keypoints')}
        >
          🔑 النقاط الرئيسية
        </button>
      </div>

      {error && (
        <div className="summary-error">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}

      {activeTab === 'summary' && (
        <div className="summary-tab-content">
          <div className="summary-actions">
            <button
              onClick={() => handleGenerateSummary(2)}
              disabled={loading}
              className="summary-btn short"
            >
              {loading ? '⏳ جاري التلخيص...' : '📄 ملخص قصير (2 جمل)'}
            </button>
            <button
              onClick={() => handleGenerateSummary(3)}
              disabled={loading}
              className="summary-btn medium"
            >
              {loading ? '⏳ جاري التلخيص...' : '📃 ملخص متوسط (3 جمل)'}
            </button>
            <button
              onClick={() => handleGenerateSummary(5)}
              disabled={loading}
              className="summary-btn long"
            >
              {loading ? '⏳ جاري التلخيص...' : '📋 ملخص طويل (5 جمل)'}
            </button>
          </div>

          {summary && (
            <div className="summary-result">
              <div className="summary-header-info">
                <span className="summary-type">
                  {getSummaryTypeLabel(summary.summaryType)} {summary.summaryType}
                </span>
                <span className="compression-ratio">
                  نسبة الضغط: {(summary.compressionRatio * 100).toFixed(1)}%
                </span>
              </div>

              <div className="summary-text">
                <p>{summary.summary}</p>
              </div>

              <div className="summary-stats">
                <div className="stat">
                  <span className="stat-label">الكلمات الأصلية</span>
                  <span className="stat-value">{summary.originalWordCount}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">كلمات الملخص</span>
                  <span className="stat-value">{summary.summaryWordCount}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">نسبة الضغط</span>
                  <span className="stat-value">
                    {(summary.compressionRatio * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {summary.keyPoints && summary.keyPoints.length > 0 && (
                <div className="summary-key-points">
                  <h4>🔑 النقاط الرئيسية:</h4>
                  <ul>
                    {summary.keyPoints.map((point, index) => (
                      <li key={index}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'keypoints' && (
        <div className="keypoints-tab-content">
          <button
            onClick={handleExtractKeyPoints}
            disabled={loading}
            className="summary-btn extract"
          >
            {loading ? '⏳ جاري الاستخراج...' : '🔑 استخراج النقاط الرئيسية'}
          </button>

          {keyPoints.length > 0 && (
            <div className="keypoints-result">
              <h4>النقاط الرئيسية المستخرجة:</h4>
              <ul className="keypoints-list">
                {keyPoints.map((point, index) => (
                  <li key={index} className="keypoint-item">
                    <span className="keypoint-number">{index + 1}</span>
                    <span className="keypoint-text">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SummaryGenerator;
