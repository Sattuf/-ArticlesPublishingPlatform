// İstatistik kartı: başlık, değer, simge ve isteğe bağlı eğilim göstergesi.
import { TrendingUp, TrendingDown } from 'lucide-react';
import './StatsCard.css';

const StatsCard = ({ title, value, icon, trend, color = '#3B82F6', subtitle }) => {
  const isPositive = trend && (trend.startsWith('+') || parseFloat(trend) > 0);

  return (
    <div className="stats-card" style={{ borderInlineStartColor: color }}>
      <div className="stats-card-header">
        <div className="stats-icon-wrapper" style={{ backgroundColor: `${color}15` }}>
          <span className="stats-icon" style={{ color }}>{icon}</span>
        </div>
        {trend && (
          <span className={`stats-trend ${isPositive ? 'positive' : 'negative'}`}>
            {isPositive ? <TrendingUp className="trend-icon" /> : <TrendingDown className="trend-icon" />}
            {trend}
          </span>
        )}
      </div>
      <div className="stats-card-body">
        <h3 className="stats-title">{title}</h3>
        <p className="stats-value" style={{ color }}>
          {typeof value === 'number' ? value.toLocaleString('en-US') : value}
        </p>
        {subtitle && <p className="stats-subtitle">{subtitle}</p>}
      </div>
      <div className="stats-card-decoration" style={{ backgroundColor: `${color}08` }}></div>
    </div>
  );
};

export default StatsCard;
