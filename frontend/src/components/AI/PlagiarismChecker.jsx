import React, { useState } from 'react';
import aiService from '../../services/aiService';
import './PlagiarismChecker.css';

const PlagiarismChecker = ({ content }) => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCheck = async () => {
    if (!content || content.trim().length < 100) {
      setError('المحتوى قصير جداً. يجب أن يكون على الأقل 100 حرف للفحص.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const plagiarismResult = await aiService.checkPlagiarism(content);
      setResult(plagiarismResult);
    } catch (err) {
      setError('حدث خطأ أثناء فحص الانتحال. حاول مرة أخرى.');
      console.error('Error checking plagiarism:', err);
    } finally {
      setLoading(false);
    }
  };

  const getVerdictColor = (verdict) => {
    switch (verdict) {
      case 'أصلي':
        return '#28a745';
      case 'مشتبه به':
        return '#ffc107';
      case 'منسوخ':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const getVerdictIcon = (verdict) => {
    switch (verdict) {
      case 'أصلي':
        return '✅';
      case 'مشتبه به':
        return '⚠️';
      case 'منسوخ':
        return '❌';
      default:
        return '❓';
    }
  };

  const getSimilarityLevel = (percentage) => {
    if (percentage >= 85) return 'عالية جداً';
    if (percentage >= 50) return 'عالية';
    if (percentage >= 30) return 'متوسطة';
    return 'منخفضة';
  };

  return (
    <div className="plagiarism-checker">
      <div className="plagiarism-header">
        <h3>🔍 كشف الانتحال</h3>
        <p className="plagiarism-description">
          تحقق من أصالة المحتوى باستخدام خوارزمية Cosine Similarity
        </p>
      </div>

      {error && (
        <div className="plagiarism-error">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}

      <button
        onClick={handleCheck}
        disabled={loading}
        className="check-btn"
      >
        {loading ? (
          <>
            <span className="spinner"></span>
            جاري الفحص...
          </>
        ) : (
          <>
            🔍 فحص الانتحال
          </>
        )}
      </button>

      {result && (
        <div className="plagiarism-result">
          <div
            className="verdict-card"
            style={{ borderColor: getVerdictColor(result.verdict) }}
          >
            <div className="verdict-header">
              <span className="verdict-icon">
                {getVerdictIcon(result.verdict)}
              </span>
              <div className="verdict-info">
                <h4 style={{ color: getVerdictColor(result.verdict) }}>
                  {result.verdict}
                </h4>
                <p className="verdict-subtitle">
                  نسبة التشابه الإجمالية: {result.overallSimilarity.toFixed(1)}%
                </p>
              </div>
            </div>

            <div className="similarity-bar">
              <div
                className="similarity-fill"
                style={{
                  width: `${result.overallSimilarity}%`,
                  backgroundColor: getVerdictColor(result.verdict)
                }}
              ></div>
            </div>

            <div className="verdict-details">
              <div className="detail-item">
                <span className="detail-label">مستوى التشابه</span>
                <span className="detail-value">
                  {getSimilarityLevel(result.overallSimilarity)}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">تاريخ الفحص</span>
                <span className="detail-value">
                  {new Date(result.checkedAt).toLocaleDateString('ar-EG')}
                </span>
              </div>
            </div>
          </div>

          {result.similarSources && result.similarSources.length > 0 && (
            <div className="similar-sources">
              <h4>📚 مصادر مشابهة ({result.similarSources.length})</h4>
              <div className="sources-list">
                {result.similarSources.map((source, index) => (
                  <div key={index} className="source-card">
                    <div className="source-header">
                      <div className="source-rank">#{index + 1}</div>
                      <div className="source-info">
                        <h5>{source.title}</h5>
                        <div className="source-similarity">
                          <span className="similarity-badge"
                            style={{
                              backgroundColor: source.similarityPercentage >= 85
                                ? '#dc3545'
                                : source.similarityPercentage >= 50
                                  ? '#ffc107'
                                  : '#28a745'
                            }}
                          >
                            {source.similarityPercentage.toFixed(1)}% تشابه
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="source-stats">
                      <div className="stat-item">
                        <span className="stat-icon">📝</span>
                        <span className="stat-text">
                          {source.matchedWordCount} كلمة متطابقة
                        </span>
                      </div>
                      {source.matchedPhrases && source.matchedPhrases.length > 0 && (
                        <div className="stat-item">
                          <span className="stat-icon">💬</span>
                          <span className="stat-text">
                            {source.matchedPhrases.length} عبارة متطابقة
                          </span>
                        </div>
                      )}
                    </div>

                    {source.matchedPhrases && source.matchedPhrases.length > 0 && (
                      <div className="matched-phrases">
                        <h6>عبارات متطابقة:</h6>
                        <ul>
                          {source.matchedPhrases.slice(0, 3).map((phrase, i) => (
                            <li key={i}>"{phrase}"</li>
                          ))}
                          {source.matchedPhrases.length > 3 && (
                            <li className="more-phrases">
                              +{source.matchedPhrases.length - 3} عبارات أخرى
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(!result.similarSources || result.similarSources.length === 0) && (
            <div className="no-sources">
              <span className="no-sources-icon">✨</span>
              <h4>محتوى أصلي!</h4>
              <p>لم يتم العثور على أي تشابه مع مقالات أخرى</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PlagiarismChecker;
