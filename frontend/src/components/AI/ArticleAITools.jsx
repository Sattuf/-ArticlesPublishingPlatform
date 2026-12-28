// Yapay zekâ araçları bileşeni. İki sekmesi vardır:
//  1) Yayınlanmış bir makaleyi bağlantısıyla özetleme (özet + ana noktalar)
//  2) Konu ve anahtar kelimelerden yapılandırılmış bir makale taslağı oluşturma
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import aiService from '../../services/aiService';
import api from '../../services/api';
import { FileText, Sparkles, Copy, Check, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import './ArticleAITools.css';

// Kullanıcı girdisini HTML'e eklemeden önce kaçış uygular (betik enjeksiyonunu önler)
const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ArticleAITools = ({ onContentGenerated }) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('summarize');
  const [loading, setLoading] = useState(false);

  // Yayınlanmış makaleyi özetleme durumu
  const [articleUrl, setArticleUrl] = useState('');
  const [summary, setSummary] = useState(null);
  const [copied, setCopied] = useState(false);

  // Yeni makale oluşturma durumu
  const [topic, setTopic] = useState('');
  const [keywords, setKeywords] = useState('');
  const [generatedContent, setGeneratedContent] = useState(null);
  const [contentCopied, setContentCopied] = useState(false);

  // Yayınlanmış makaleyi özetler
  const handleSummarizeArticle = async () => {
    if (!articleUrl.trim()) {
      toast.error(t('aiTools.enterUrl'));
      return;
    }

    setLoading(true);
    setSummary(null);

    try {
      // Tam bağlantı (…/article/<slug>), yalnızca slug veya makale numarası kabul edilir
      const input = articleUrl.trim().split(/[?#]/)[0].replace(/\/+$/, '');
      const lastPart = input.split('/').pop();
      let slug;
      try {
        slug = decodeURIComponent(lastPart);
      } catch {
        slug = lastPart;
      }

      const endpoint = /^\d+$/.test(slug)
        ? `/articles/${slug}`
        : `/articles/slug/${encodeURIComponent(slug)}`;
      const { data: article } = await api.get(endpoint);

      // HTML içerikten düz metni çıkar
      const temp = document.createElement('div');
      temp.innerHTML = article?.content || '';
      const text = (temp.textContent || '').trim();
      if (!text) {
        toast.error(t('articles.notFound'));
        return;
      }

      // Tek çağrı hem özeti hem de ana noktaları döndürür
      const summaryResult = await aiService.generateAutoSummary(text, 3);

      setSummary({
        ...summaryResult,
        keyPoints: (summaryResult.keyPoints || []).map((p) => p.replace(/^[•\-*\s]+/, '')),
        originalTitle: article.title,
        originalAuthor: article.author?.displayName
      });

      toast.success(t('aiTools.summarized'));
    } catch (error) {
      console.error('Error summarizing article:', error);
      toast.error(error.status === 404 ? t('articles.notFound') : (error.message || t('aiTools.summarizeFailed')));
    } finally {
      setLoading(false);
    }
  };

  // Konu ve anahtar kelimelerden makale taslağı oluşturur
  const handleGenerateArticle = async () => {
    if (!topic.trim()) {
      toast.error(t('aiTools.enterTopic'));
      return;
    }

    setLoading(true);
    setGeneratedContent(null);

    try {
      const keywordsList = keywords.split(',').map(k => k.trim()).filter(Boolean);
      const safeTopic = escapeHtml(topic.trim());

      // Başlık önerileri sunucudaki yazma yardımcısından gelir
      const titlePrompt = keywordsList.length > 0
        ? t('aiTools.template.titlePromptWithKeywords', { topic: topic.trim(), keywords: keywordsList.join(', ') })
        : t('aiTools.template.titlePrompt', { topic: topic.trim() });
      const titles = await aiService.generateTitles(titlePrompt, 5);

      // Makale bölümleri seçili dildeki şablonlardan oluşturulur
      const outline = t('aiTools.template.outline', { topic: safeTopic, returnObjects: true });
      const keywordText = keywordsList.length > 0
        ? t('aiTools.template.keywordText', { keywords: keywordsList.slice(0, 3).map(escapeHtml).join(', ') })
        : '';

      const fullContent = [
        t('aiTools.template.introduction', { topic: safeTopic, keywordText }),
        t('aiTools.template.main', { topic: safeTopic }),
        t('aiTools.template.conclusion', { topic: safeTopic }),
      ].join('\n\n');

      // Etiket önerileri
      const tags = await aiService.suggestTags(fullContent, 10);

      setGeneratedContent({
        titles: titles,
        selectedTitle: titles[0],
        content: fullContent,
        tags: tags,
        outline: outline,
        wordCount: fullContent.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length
      });

      toast.success(t('aiTools.generated'));
    } catch (error) {
      console.error('Error generating article:', error);
      toast.error(t('aiTools.generateFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleCopySummary = () => {
    if (summary) {
      const text = `${summary.summary}\n\n${t('article.keyPoints')}:\n${summary.keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}`;
      navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(t('article.summaryCopied'));
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyContent = () => {
    if (generatedContent) {
      navigator.clipboard.writeText(generatedContent.content);
      setContentCopied(true);
      toast.success(t('aiTools.contentCopied'));
      setTimeout(() => setContentCopied(false), 2000);
    }
  };

  // Oluşturulan içeriği düzenleyiciye gönderir
  const handleUseContent = () => {
    if (generatedContent && onContentGenerated) {
      onContentGenerated({
        title: generatedContent.selectedTitle,
        content: generatedContent.content,
        tags: generatedContent.tags
      });
    }
  };

  return (
    <div className="article-ai-tools">
      <div className="tools-header">
        <h2>🤖 {t('aiTools.pageTitle')}</h2>
        <p>{t('aiTools.headerSubtitle')}</p>
      </div>

      <div className="tools-tabs">
        <button
          className={`tab ${activeTab === 'summarize' ? 'active' : ''}`}
          onClick={() => setActiveTab('summarize')}
        >
          <FileText size={20} />
          {t('aiTools.tabSummarize')}
        </button>
        <button
          className={`tab ${activeTab === 'generate' ? 'active' : ''}`}
          onClick={() => setActiveTab('generate')}
        >
          <Sparkles size={20} />
          {t('aiTools.tabGenerate')}
        </button>
      </div>

      {activeTab === 'summarize' && (
        <div className="tab-content">
          <div className="input-section">
            <label>{t('aiTools.urlLabel')}</label>
            <div className="input-with-button">
              <input
                type="text"
                value={articleUrl}
                onChange={(e) => setArticleUrl(e.target.value)}
                placeholder="https://example.com/article/..."
                disabled={loading}
              />
              <button
                onClick={handleSummarizeArticle}
                disabled={loading}
                className="primary-btn"
              >
                {loading ? (
                  <>
                    <Loader className="spin" size={18} />
                    {t('article.summarizing')}
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    {t('aiTools.summarize')}
                  </>
                )}
              </button>
            </div>
            <p className="hint">💡 {t('aiTools.urlHint')}</p>
          </div>

          {summary && (
            <div className="result-section">
              <div className="result-header">
                <h3>📝 {t('aiTools.articleSummary')}</h3>
                <button onClick={handleCopySummary} className="copy-btn">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? t('common.copied') : t('common.copy')}
                </button>
              </div>

              <div className="original-info">
                <p><strong>{t('aiTools.originalTitle')}:</strong> {summary.originalTitle}</p>
                <p><strong>{t('common.author')}:</strong> {summary.originalAuthor}</p>
              </div>

              <div className="summary-box">
                <p>{summary.summary}</p>
              </div>

              <div className="stats-row">
                <div className="stat">
                  <span className="label">{t('aiTools.originalWords')}</span>
                  <span className="value">{summary.originalWordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">{t('aiTools.summaryWords')}</span>
                  <span className="value">{summary.summaryWordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">{t('article.compression')}</span>
                  <span className="value">{(summary.compressionRatio * 100).toFixed(0)}%</span>
                </div>
              </div>

              {summary.keyPoints && summary.keyPoints.length > 0 && (
                <div className="key-points">
                  <h4>🔑 {t('article.keyPoints')}:</h4>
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

      {activeTab === 'generate' && (
        <div className="tab-content">
          <div className="input-section">
            <label>{t('aiTools.topicLabel')}</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t('aiTools.topicPlaceholder')}
              disabled={loading}
            />

            <label>{t('aiTools.keywordsLabel')}</label>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder={t('aiTools.keywordsPlaceholder')}
              disabled={loading}
            />

            <button
              onClick={handleGenerateArticle}
              disabled={loading}
              className="primary-btn full-width"
            >
              {loading ? (
                <>
                  <Loader className="spin" size={18} />
                  {t('aiTools.generating')}
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  {t('aiTools.generate')}
                </>
              )}
            </button>

            <p className="hint">💡 {t('aiTools.generateHint')}</p>
          </div>

          {generatedContent && (
            <div className="result-section">
              <div className="result-header">
                <h3>✨ {t('aiTools.generatedArticle')}</h3>
                <div className="header-actions">
                  <button onClick={handleCopyContent} className="copy-btn">
                    {contentCopied ? <Check size={16} /> : <Copy size={16} />}
                    {contentCopied ? t('common.copied') : t('common.copy')}
                  </button>
                  {onContentGenerated && (
                    <button onClick={handleUseContent} className="use-btn">
                      {t('aiTools.useInEditor')}
                    </button>
                  )}
                </div>
              </div>

              <div className="titles-section">
                <h4>📌 {t('aiTools.suggestedTitles')}:</h4>
                <div className="titles-list">
                  {generatedContent.titles.map((title, index) => (
                    <div
                      key={index}
                      className={`title-option ${title === generatedContent.selectedTitle ? 'selected' : ''}`}
                      onClick={() => setGeneratedContent({...generatedContent, selectedTitle: title})}
                    >
                      {title}
                    </div>
                  ))}
                </div>
              </div>

              <div className="content-preview">
                <h4>📄 {t('editor.content')}:</h4>
                <div
                  className="content-html"
                  dir="auto"
                  dangerouslySetInnerHTML={{ __html: generatedContent.content }}
                />
              </div>

              <div className="tags-section">
                <h4>🏷️ {t('aiTools.suggestedTags')}:</h4>
                <div className="tags-list">
                  {generatedContent.tags.map((tag, index) => (
                    <span key={index} className="tag">{tag}</span>
                  ))}
                </div>
              </div>

              <div className="stats-row">
                <div className="stat">
                  <span className="label">{t('aiTools.wordCount')}</span>
                  <span className="value">{generatedContent.wordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">{t('aiTools.sections')}</span>
                  <span className="value">{generatedContent.outline.length}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ArticleAITools;
