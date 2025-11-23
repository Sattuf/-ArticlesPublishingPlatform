import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { updateDraft } from '../../store/slices/editorSlice';
import ArticleAITools from '../../components/AI/ArticleAITools';
import toast from 'react-hot-toast';

function AIToolsPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleContentGenerated = ({ title, content, tags }) => {
    // Update draft with generated content
    dispatch(updateDraft({ title, content, tags }));
    
    // Navigate to editor
    toast.success('تم نقل المحتوى إلى المحرر. يمكنك الآن تعديله ونشره!');
    setTimeout(() => {
      navigate('/dashboard/editor');
    }, 1000);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          🤖 أدوات الذكاء الاصطناعي المتقدمة
        </h1>
        <p className="text-gray-600">
          استخدم قوة الذكاء الاصطناعي لتلخيص المقالات المنشورة أو إنشاء مقالات جديدة بسهولة
        </p>
      </div>

      <ArticleAITools onContentGenerated={handleContentGenerated} />

      <div className="mt-8 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-3">💡 نصائح للاستخدام الأمثل:</h3>
        <ul className="space-y-2 text-gray-700">
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>تلخيص المقالات:</strong> الصق رابط أي مقال منشور للحصول على ملخص ذكي مع النقاط الرئيسية</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>إنشاء مقالات:</strong> أدخل موضوع المقال وكلمات مفتاحية للحصول على مقال متكامل بهيكل احترافي</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>التعديل:</strong> المحتوى المُنشأ هو نقطة بداية - يمكنك تعديله وتخصيصه حسب احتياجاتك</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>العناوين:</strong> اختر من بين 5 عناوين مقترحة أو استخدمها كمصدر إلهام</span>
          </li>
        </ul>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg p-6 shadow-md border-t-4 border-purple-500">
          <div className="text-3xl mb-2">📝</div>
          <h4 className="font-bold text-gray-800 mb-1">تلخيص ذكي</h4>
          <p className="text-sm text-gray-600">خوارزمية TextRank المتقدمة لتلخيص دقيق</p>
        </div>
        <div className="bg-white rounded-lg p-6 shadow-md border-t-4 border-blue-500">
          <div className="text-3xl mb-2">✨</div>
          <h4 className="font-bold text-gray-800 mb-1">إنشاء محتوى</h4>
          <p className="text-sm text-gray-600">مقالات متكاملة بهيكل احترافي</p>
        </div>
        <div className="bg-white rounded-lg p-6 shadow-md border-t-4 border-green-500">
          <div className="text-3xl mb-2">🎯</div>
          <h4 className="font-bold text-gray-800 mb-1">عناوين جذابة</h4>
          <p className="text-sm text-gray-600">5 عناوين مقترحة لكل مقال</p>
        </div>
      </div>
    </div>
  );
}

export default AIToolsPage;
