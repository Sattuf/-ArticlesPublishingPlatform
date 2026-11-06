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
    toast.success('İçerik düzenleyiciye aktarıldı. Artık düzenleyip yayımlayabilirsiniz!');
    setTimeout(() => {
      navigate('/dashboard/editor');
    }, 1000);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-ink mb-2">
          🤖 Gelişmiş yapay zekâ araçları
        </h1>
        <p className="text-ink-soft">
          Yapay zekâ ile yayımlanmış makaleleri özetleyin veya kolayca yeni makaleler oluşturun
        </p>
      </div>

      <ArticleAITools onContentGenerated={handleContentGenerated} />

      <div className="mt-8 bg-paper rounded-xl p-6">
        <h3 className="text-lg font-bold text-ink mb-3">💡 En iyi kullanım için ipuçları:</h3>
        <ul className="space-y-2 text-ink">
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>Makale özetleme:</strong> Ana noktalarla akıllı özet için yayımlanmış bir makalenin bağlantısını yapıştırın</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>Makale oluşturma:</strong> Profesyonel yapıda eksiksiz bir makale için konu ve anahtar kelimeler girin</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>Düzenleme:</strong> Oluşturulan içerik bir başlangıç noktasıdır, ihtiyacınıza göre düzenleyebilirsiniz</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-purple-600 font-bold">•</span>
            <span><strong>Başlıklar:</strong> 5 önerilen başlıktan birini seçin veya ilham kaynağı olarak kullanın</span>
          </li>
        </ul>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface rounded-lg p-6 shadow-md border-t-4 border-purple-500">
          <div className="text-3xl mb-2">📝</div>
          <h4 className="font-bold text-ink mb-1">Akıllı özet</h4>
          <p className="text-sm text-ink-soft">Doğru özetler için gelişmiş TextRank algoritması</p>
        </div>
        <div className="bg-surface rounded-lg p-6 shadow-md border-t-4 border-blue-500">
          <div className="text-3xl mb-2">✨</div>
          <h4 className="font-bold text-ink mb-1">İçerik oluşturma</h4>
          <p className="text-sm text-ink-soft">Profesyonel yapıda eksiksiz makaleler</p>
        </div>
        <div className="bg-surface rounded-lg p-6 shadow-md border-t-4 border-green-500">
          <div className="text-3xl mb-2">🎯</div>
          <h4 className="font-bold text-ink mb-1">Çekici başlıklar</h4>
          <p className="text-sm text-ink-soft">Her makale için 5 başlık önerisi</p>
        </div>
      </div>
    </div>
  );
}

export default AIToolsPage;
