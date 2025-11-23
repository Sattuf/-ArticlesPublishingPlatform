import React from 'react';
import AnalyticsDashboard from '../../components/AI/AnalyticsDashboard';

function AIAnalyticsPage() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          📊 التحليلات الذكية
        </h1>
        <p className="text-gray-600">
          تحليل شامل لسلوكك والاتجاهات في المنصة باستخدام الذكاء الاصطناعي
        </p>
      </div>
      
      <AnalyticsDashboard />
    </div>
  );
}

export default AIAnalyticsPage;
