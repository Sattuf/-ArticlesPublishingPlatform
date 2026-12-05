// Basit SVG çizgi grafik: veri noktaları, ipuçları ve en yüksek/en düşük/ortalama özet.
import { useTranslation } from 'react-i18next';
import { localeOf } from '../../i18n';
import './LineChart.css';

const LineChart = ({ data, title, color = '#3B82F6', height = 200 }) => {
  const { t, i18n } = useTranslation();
  const fmt = (n) => n.toLocaleString(localeOf(i18n.language));

  if (!data || data.length === 0) {
    return (
      <div className="chart-empty">
        <p>{t('chart.noData')}</p>
      </div>
    );
  }

  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));
  const range = maxValue - minValue || 1;

  const points = data.map((item, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 100 - ((item.value - minValue) / range) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="line-chart">
      <h3 className="chart-title">{title}</h3>
      <div className="chart-container" style={{ height: `${height}px` }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="chart-svg">
          {/* Izgara çizgileri */}
          <line x1="0" y1="25" x2="100" y2="25" stroke="#e5e7eb" strokeWidth="0.2" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="#e5e7eb" strokeWidth="0.2" />
          <line x1="0" y1="75" x2="100" y2="75" stroke="#e5e7eb" strokeWidth="0.2" />

          {/* Çizginin altındaki alan */}
          <polygon
            points={`0,100 ${points} 100,100`}
            fill={color}
            fillOpacity="0.1"
            className="chart-area"
          />

          {/* Çizgi */}
          <polyline
            points={points}
            fill="none"
            stroke={color}
            strokeWidth="0.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="chart-line"
          />

          {/* Veri noktaları */}
          {data.map((item, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = 100 - ((item.value - minValue) / range) * 100;
            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="0.8"
                fill={color}
                className="chart-point"
              />
            );
          })}
        </svg>

        {/* İpucu katmanı */}
        <div className="chart-overlay">
          {data.map((item, index) => (
            <div
              key={index}
              className="chart-tooltip-trigger"
              style={{ left: `${(index / (data.length - 1)) * 100}%` }}
            >
              <div className="chart-tooltip">
                <div className="tooltip-label">{item.label}</div>
                <div className="tooltip-value" style={{ color }}>
                  {fmt(item.value)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* X ekseni etiketleri */}
      <div className="chart-labels">
        {data.filter((_, i) => i % Math.ceil(data.length / 6) === 0).map((item, index) => (
          <span key={index} className="chart-label">
            {item.label}
          </span>
        ))}
      </div>

      {/* Özet değerler */}
      <div className="chart-stats">
        <div className="chart-stat">
          <span className="stat-label">{t('chart.max')}</span>
          <span className="stat-value" style={{ color }}>
            {fmt(maxValue)}
          </span>
        </div>
        <div className="chart-stat">
          <span className="stat-label">{t('chart.min')}</span>
          <span className="stat-value" style={{ color }}>
            {fmt(minValue)}
          </span>
        </div>
        <div className="chart-stat">
          <span className="stat-label">{t('chart.avg')}</span>
          <span className="stat-value" style={{ color }}>
            {fmt(Math.round(data.reduce((sum, d) => sum + d.value, 0) / data.length))}
          </span>
        </div>
      </div>
    </div>
  );
};

export default LineChart;
