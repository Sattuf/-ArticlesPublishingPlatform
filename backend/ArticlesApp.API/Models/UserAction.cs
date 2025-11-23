namespace ArticlesApp.API.Models;

/// <summary>
/// أنواع تفاعلات المستخدم مع المقالات
/// </summary>
public enum UserAction
{
    View,      // مشاهدة المقال
    Like,      // الإعجاب
    Comment,   // التعليق
    Share,     // المشاركة
    Bookmark,  // الحفظ
    Read       // قراءة كاملة (وصل لنهاية المقال)
}
