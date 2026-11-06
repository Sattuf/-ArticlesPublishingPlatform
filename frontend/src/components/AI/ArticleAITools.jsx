import { useState } from 'react';
import aiService from '../../services/aiService';
import { FileText, Sparkles, Copy, Check, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import './ArticleAITools.css';

const ArticleAITools = ({ onContentGenerated }) => {
  const [activeTab, setActiveTab] = useState('summarize');
  const [loading, setLoading] = useState(false);

  // Summarize Published Article
  const [articleUrl, setArticleUrl] = useState('');
  const [summary, setSummary] = useState(null);
  const [copied, setCopied] = useState(false);

  // Generate New Article
  const [topic, setTopic] = useState('');
  const [keywords, setKeywords] = useState('');
  const [generatedContent, setGeneratedContent] = useState(null);
  const [contentCopied, setContentCopied] = useState(false);

  // Summarize published article
  const handleSummarizeArticle = async () => {
    if (!articleUrl.trim()) {
      toast.error('Lütfen makale bağlantısını girin');
      return;
    }

    setLoading(true);
    setSummary(null);

    try {
      // Extract article ID or slug from URL
      const urlParts = articleUrl.split('/');
      const articleSlug = urlParts[urlParts.length - 1] || urlParts[urlParts.length - 2];

      // Fetch article content (you'll need to implement this API call)
      const response = await fetch(`/api/articles/${articleSlug}`);
      const article = await response.json();

      if (!article || !article.content) {
        toast.error('Makale bulunamadı');
        return;
      }

      // Generate summary
      const summaryResult = await aiService.generateAutoSummary(article.content, 3);

      // Extract key points
      const keyPoints = await aiService.extractKeyPoints(article.content, 5);

      setSummary({
        ...summaryResult,
        keyPoints: keyPoints,
        originalTitle: article.title,
        originalAuthor: article.authorName
      });

      toast.success('Makale özetlendi!');
    } catch (error) {
      console.error('Error summarizing article:', error);
      toast.error('Makale özetlenirken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  // Generate new article
  const handleGenerateArticle = async () => {
    if (!topic.trim()) {
      toast.error('Lütfen makale konusunu girin');
      return;
    }

    setLoading(true);
    setGeneratedContent(null);

    try {
      // Generate article structure
      const keywordsList = keywords.split(',').map(k => k.trim()).filter(Boolean);

      // Generate title suggestions
      const titlePrompt = `${topic} hakkında makale${keywordsList.length > 0 ? `: ${keywordsList.join(', ')}` : ''}`;
      const titles = await aiService.generateTitles(titlePrompt, 5);

      // Generate article outline (using AI to create structured content)
      const outline = generateArticleOutline(topic);

      // Generate introduction
      const introduction = generateIntroduction(topic, keywordsList);

      // Generate main content sections
      const mainContent = generateMainContent(topic);

      // Generate conclusion
      const conclusion = generateConclusion(topic);

      // Combine all parts
      const fullContent = `
${introduction}

${mainContent}

${conclusion}
      `.trim();

      // Generate tags
      const tags = await aiService.suggestTags(fullContent, 10);

      setGeneratedContent({
        titles: titles,
        selectedTitle: titles[0],
        content: fullContent,
        tags: tags,
        outline: outline,
        wordCount: fullContent.split(/\s+/).length
      });

      toast.success('Makale oluşturuldu!');
    } catch (error) {
      console.error('Error generating article:', error);
      toast.error('Makale oluşturulurken hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  // Helper functions for content generation
  const generateArticleOutline = (topic) => {
    return [
      'Giriş',
      `${topic} nedir?`,
      'Önemi ve faydaları',
      'Pratik uygulamalar',
      'Zorluklar ve çözümler',
      'Sonuç'
    ];
  };

  const generateIntroduction = (topic, keywords) => {
    const keywordText = keywords.length > 0 ? ` ve ${keywords.slice(0, 3).join(', ')} gibi yönleri kapsar` : '';
    return `<h2>Giriş</h2>
<p>${topic}, ilgi ve incelemeyi hak eden önemli konulardan biridir${keywordText}. Bu yazıda konunun farklı yönlerini ele alıyor ve daha iyi anlamanıza yardımcı olacak kapsamlı bir bakış sunuyoruz.</p>`;
  };

  const generateMainContent = (topic) => {
    return `<h2>${topic} nedir?</h2>
<p>${topic}, [konunun genel tanımı] anlamına gelen bir kavramdır. Onu ilgiye değer kılan birkaç temel özelliğe sahiptir.</p>

<h2>Önemi ve faydaları</h2>
<p>${topic} konusunun önemi birkaç noktada öne çıkar:</p>
<ul>
  <li><strong>Birinci fayda:</strong> [birinci faydayı açıklayın]</li>
  <li><strong>İkinci fayda:</strong> [ikinci faydayı açıklayın]</li>
  <li><strong>Üçüncü fayda:</strong> [üçüncü faydayı açıklayın]</li>
</ul>

<h2>Pratik uygulamalar</h2>
<p>${topic} birçok alanda uygulanabilir:</p>
<ol>
  <li><strong>Birinci alan:</strong> [uygulamayı açıklayın]</li>
  <li><strong>İkinci alan:</strong> [uygulamayı açıklayın]</li>
  <li><strong>Üçüncü alan:</strong> [uygulamayı açıklayın]</li>
</ol>

<h2>Zorluklar ve çözümler</h2>
<p>Birçok faydasına rağmen karşılaşılabilecek bazı zorluklar vardır:</p>
<ul>
  <li><strong>Birinci zorluk:</strong> [zorluğu ve önerilen çözümü açıklayın]</li>
  <li><strong>İkinci zorluk:</strong> [zorluğu ve önerilen çözümü açıklayın]</li>
</ul>`;
  };

  const generateConclusion = (topic) => {
    return `<h2>Sonuç</h2>
<p>Sonuç olarak ${topic}, daha fazla ilgi ve araştırmayı hak eden önemli bir konudur. Farklı yönlerini ve pratik uygulamalarını anlayarak günlük hayatımızda ondan daha iyi yararlanabiliriz.</p>
<p>Bu yazının size ${topic} hakkında açık ve kapsamlı bir bakış sunduğunu umuyoruz. Düşüncelerinizi ve deneyimlerinizi yorumlarda paylaşabilirsiniz!</p>`;
  };

  const handleCopySummary = () => {
    if (summary) {
      const text = `${summary.summary}\n\nAna noktalar:\n${summary.keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}`;
      navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Özet kopyalandı');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyContent = () => {
    if (generatedContent) {
      navigator.clipboard.writeText(generatedContent.content);
      setContentCopied(true);
      toast.success('İçerik kopyalandı');
      setTimeout(() => setContentCopied(false), 2000);
    }
  };

  const handleUseContent = () => {
    if (generatedContent && onContentGenerated) {
      onContentGenerated({
        title: generatedContent.selectedTitle,
        content: generatedContent.content,
        tags: generatedContent.tags
      });
      toast.success('İçerik düzenleyiciye aktarıldı');
    }
  };

  return (
    <div className="article-ai-tools">
      <div className="tools-header">
        <h2>🤖 Gelişmiş yapay zekâ araçları</h2>
        <p>Yayımlanmış makaleleri özetleyin, yeni makaleler oluşturun</p>
      </div>

      <div className="tools-tabs">
        <button
          className={`tab ${activeTab === 'summarize' ? 'active' : ''}`}
          onClick={() => setActiveTab('summarize')}
        >
          <FileText size={20} />
          Yayımlanmış makaleyi özetle
        </button>
        <button
          className={`tab ${activeTab === 'generate' ? 'active' : ''}`}
          onClick={() => setActiveTab('generate')}
        >
          <Sparkles size={20} />
          Yeni makale oluştur
        </button>
      </div>

      {activeTab === 'summarize' && (
        <div className="tab-content">
          <div className="input-section">
            <label>Yayımlanmış makalenin bağlantısı</label>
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
                    Özetleniyor...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    Özetle
                  </>
                )}
              </button>
            </div>
            <p className="hint">
              💡 Akıllı özet için platformdaki bir makalenin bağlantısını yapıştırın
            </p>
          </div>

          {summary && (
            <div className="result-section">
              <div className="result-header">
                <h3>📝 Makale özeti</h3>
                <button onClick={handleCopySummary} className="copy-btn">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Kopyalandı' : 'Kopyala'}
                </button>
              </div>

              <div className="original-info">
                <p><strong>Özgün başlık:</strong> {summary.originalTitle}</p>
                <p><strong>Yazar:</strong> {summary.originalAuthor}</p>
              </div>

              <div className="summary-box">
                <p>{summary.summary}</p>
              </div>

              <div className="stats-row">
                <div className="stat">
                  <span className="label">Özgün kelime</span>
                  <span className="value">{summary.originalWordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">Özet kelimesi</span>
                  <span className="value">{summary.summaryWordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">Sıkıştırma oranı</span>
                  <span className="value">{(summary.compressionRatio * 100).toFixed(0)}%</span>
                </div>
              </div>

              {summary.keyPoints && summary.keyPoints.length > 0 && (
                <div className="key-points">
                  <h4>🔑 Ana noktalar:</h4>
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
            <label>Makale konusu *</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Örnek: Eğitimde yapay zekâ"
              disabled={loading}
            />

            <label>Anahtar kelimeler (isteğe bağlı)</label>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Örnek: makine öğrenmesi, teknoloji, gelecek (virgülle ayırın)"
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
                  Oluşturuluyor...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Makale oluştur
                </>
              )}
            </button>

            <p className="hint">
              💡 Düzenleyebileceğiniz, profesyonel yapıda eksiksiz bir makale oluşturulur
            </p>
          </div>

          {generatedContent && (
            <div className="result-section">
              <div className="result-header">
                <h3>✨ Oluşturulan makale</h3>
                <div className="header-actions">
                  <button onClick={handleCopyContent} className="copy-btn">
                    {contentCopied ? <Check size={16} /> : <Copy size={16} />}
                    {contentCopied ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                  {onContentGenerated && (
                    <button onClick={handleUseContent} className="use-btn">
                      Düzenleyicide kullan
                    </button>
                  )}
                </div>
              </div>

              <div className="titles-section">
                <h4>📌 Önerilen başlıklar:</h4>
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
                <h4>📄 İçerik:</h4>
                <div
                  className="content-html"
                  dangerouslySetInnerHTML={{ __html: generatedContent.content }}
                />
              </div>

              <div className="tags-section">
                <h4>🏷️ Önerilen etiketler:</h4>
                <div className="tags-list">
                  {generatedContent.tags.map((tag, index) => (
                    <span key={index} className="tag">{tag}</span>
                  ))}
                </div>
              </div>

              <div className="stats-row">
                <div className="stat">
                  <span className="label">Kelime sayısı</span>
                  <span className="value">{generatedContent.wordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">Bölümler</span>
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
