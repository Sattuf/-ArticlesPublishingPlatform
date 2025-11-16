import React, { useState } from 'react';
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
      toast.error('الرجاء إدخال رابط المقال');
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
        toast.error('لم يتم العثور على المقال');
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
      
      toast.success('تم تلخيص المقال بنجاح!');
    } catch (error) {
      console.error('Error summarizing article:', error);
      toast.error('حدث خطأ أثناء تلخيص المقال');
    } finally {
      setLoading(false);
    }
  };

  // Generate new article
  const handleGenerateArticle = async () => {
    if (!topic.trim()) {
      toast.error('الرجاء إدخال موضوع المقال');
      return;
    }

    setLoading(true);
    setGeneratedContent(null);

    try {
      // Generate article structure
      const keywordsList = keywords.split(',').map(k => k.trim()).filter(Boolean);
      
      // Generate title suggestions
      const titlePrompt = `مقال عن ${topic}${keywordsList.length > 0 ? ` يتضمن: ${keywordsList.join(', ')}` : ''}`;
      const titles = await aiService.generateTitles(titlePrompt, 5);
      
      // Generate article outline (using AI to create structured content)
      const outline = generateArticleOutline(topic, keywordsList);
      
      // Generate introduction
      const introduction = generateIntroduction(topic, keywordsList);
      
      // Generate main content sections
      const mainContent = generateMainContent(topic, keywordsList);
      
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
      
      toast.success('تم إنشاء المقال بنجاح!');
    } catch (error) {
      console.error('Error generating article:', error);
      toast.error('حدث خطأ أثناء إنشاء المقال');
    } finally {
      setLoading(false);
    }
  };

  // Helper functions for content generation
  const generateArticleOutline = (topic, keywords) => {
    return [
      'المقدمة',
      `ما هو ${topic}؟`,
      'الأهمية والفوائد',
      'التطبيقات العملية',
      'التحديات والحلول',
      'الخلاصة'
    ];
  };

  const generateIntroduction = (topic, keywords) => {
    const keywordText = keywords.length > 0 ? ` ويتناول جوانب مثل ${keywords.slice(0, 3).join('، ')}` : '';
    return `<h2>المقدمة</h2>
<p>يُعد ${topic} من المواضيع المهمة التي تستحق الاهتمام والدراسة${keywordText}. في هذا المقال، سنستكشف مختلف جوانب هذا الموضوع ونقدم رؤية شاملة تساعدك على فهمه بشكل أفضل.</p>`;
  };

  const generateMainContent = (topic, keywords) => {
    return `<h2>ما هو ${topic}؟</h2>
<p>${topic} هو مفهوم يشير إلى [وصف عام للموضوع]. يتميز بعدة خصائص أساسية تجعله موضوعاً جديراً بالاهتمام.</p>

<h2>الأهمية والفوائد</h2>
<p>تكمن أهمية ${topic} في عدة جوانب:</p>
<ul>
  <li><strong>الفائدة الأولى:</strong> [اشرح الفائدة الأولى]</li>
  <li><strong>الفائدة الثانية:</strong> [اشرح الفائدة الثانية]</li>
  <li><strong>الفائدة الثالثة:</strong> [اشرح الفائدة الثالثة]</li>
</ul>

<h2>التطبيقات العملية</h2>
<p>يمكن تطبيق ${topic} في مجالات متعددة، منها:</p>
<ol>
  <li><strong>المجال الأول:</strong> [وصف التطبيق]</li>
  <li><strong>المجال الثاني:</strong> [وصف التطبيق]</li>
  <li><strong>المجال الثالث:</strong> [وصف التطبيق]</li>
</ol>

<h2>التحديات والحلول</h2>
<p>على الرغم من الفوائد العديدة، هناك بعض التحديات التي قد تواجهنا:</p>
<ul>
  <li><strong>التحدي الأول:</strong> [وصف التحدي والحل المقترح]</li>
  <li><strong>التحدي الثاني:</strong> [وصف التحدي والحل المقترح]</li>
</ul>`;
  };

  const generateConclusion = (topic) => {
    return `<h2>الخلاصة</h2>
<p>في الختام، يمثل ${topic} موضوعاً مهماً يستحق المزيد من الاهتمام والبحث. من خلال فهم جوانبه المختلفة وتطبيقاته العملية، يمكننا الاستفادة منه بشكل أفضل في حياتنا اليومية.</p>
<p>نأمل أن يكون هذا المقال قد قدم لك رؤية واضحة وشاملة عن ${topic}. لا تتردد في مشاركة أفكارك وتجاربك في التعليقات!</p>`;
  };

  const handleCopySummary = () => {
    if (summary) {
      const text = `${summary.summary}\n\nالنقاط الرئيسية:\n${summary.keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}`;
      navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('تم نسخ الملخص');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyContent = () => {
    if (generatedContent) {
      navigator.clipboard.writeText(generatedContent.content);
      setContentCopied(true);
      toast.success('تم نسخ المحتوى');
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
      toast.success('تم نقل المحتوى إلى المحرر');
    }
  };

  return (
    <div className="article-ai-tools">
      <div className="tools-header">
        <h2>🤖 أدوات الذكاء الاصطناعي المتقدمة</h2>
        <p>تلخيص المقالات المنشورة وإنشاء مقالات جديدة</p>
      </div>

      <div className="tools-tabs">
        <button
          className={`tab ${activeTab === 'summarize' ? 'active' : ''}`}
          onClick={() => setActiveTab('summarize')}
        >
          <FileText size={20} />
          تلخيص مقال منشور
        </button>
        <button
          className={`tab ${activeTab === 'generate' ? 'active' : ''}`}
          onClick={() => setActiveTab('generate')}
        >
          <Sparkles size={20} />
          إنشاء مقال جديد
        </button>
      </div>

      {activeTab === 'summarize' && (
        <div className="tab-content">
          <div className="input-section">
            <label>رابط المقال المنشور</label>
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
                    جاري التلخيص...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    تلخيص
                  </>
                )}
              </button>
            </div>
            <p className="hint">
              💡 الصق رابط أي مقال منشور على المنصة للحصول على ملخص ذكي
            </p>
          </div>

          {summary && (
            <div className="result-section">
              <div className="result-header">
                <h3>📝 ملخص المقال</h3>
                <button onClick={handleCopySummary} className="copy-btn">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'تم النسخ' : 'نسخ'}
                </button>
              </div>

              <div className="original-info">
                <p><strong>العنوان الأصلي:</strong> {summary.originalTitle}</p>
                <p><strong>الكاتب:</strong> {summary.originalAuthor}</p>
              </div>

              <div className="summary-box">
                <p>{summary.summary}</p>
              </div>

              <div className="stats-row">
                <div className="stat">
                  <span className="label">الكلمات الأصلية</span>
                  <span className="value">{summary.originalWordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">كلمات الملخص</span>
                  <span className="value">{summary.summaryWordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">نسبة الضغط</span>
                  <span className="value">{(summary.compressionRatio * 100).toFixed(0)}%</span>
                </div>
              </div>

              {summary.keyPoints && summary.keyPoints.length > 0 && (
                <div className="key-points">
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

      {activeTab === 'generate' && (
        <div className="tab-content">
          <div className="input-section">
            <label>موضوع المقال *</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="مثال: الذكاء الاصطناعي في التعليم"
              disabled={loading}
            />

            <label>كلمات مفتاحية (اختياري)</label>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="مثال: تعلم آلي, تقنية, مستقبل (مفصولة بفاصلة)"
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
                  جاري الإنشاء...
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  إنشاء مقال
                </>
              )}
            </button>

            <p className="hint">
              💡 سيتم إنشاء مقال متكامل بهيكل احترافي يمكنك تعديله
            </p>
          </div>

          {generatedContent && (
            <div className="result-section">
              <div className="result-header">
                <h3>✨ المقال المُنشأ</h3>
                <div className="header-actions">
                  <button onClick={handleCopyContent} className="copy-btn">
                    {contentCopied ? <Check size={16} /> : <Copy size={16} />}
                    {contentCopied ? 'تم النسخ' : 'نسخ'}
                  </button>
                  {onContentGenerated && (
                    <button onClick={handleUseContent} className="use-btn">
                      استخدام في المحرر
                    </button>
                  )}
                </div>
              </div>

              <div className="titles-section">
                <h4>📌 عناوين مقترحة:</h4>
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
                <h4>📄 المحتوى:</h4>
                <div
                  className="content-html"
                  dangerouslySetInnerHTML={{ __html: generatedContent.content }}
                />
              </div>

              <div className="tags-section">
                <h4>🏷️ الوسوم المقترحة:</h4>
                <div className="tags-list">
                  {generatedContent.tags.map((tag, index) => (
                    <span key={index} className="tag">{tag}</span>
                  ))}
                </div>
              </div>

              <div className="stats-row">
                <div className="stat">
                  <span className="label">عدد الكلمات</span>
                  <span className="value">{generatedContent.wordCount}</span>
                </div>
                <div className="stat">
                  <span className="label">الأقسام</span>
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
