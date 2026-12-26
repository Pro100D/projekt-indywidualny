import './StatTile.css';

export default function StatTile({ label, value, hint }) {
  return (
    <div className="stat-tile">
      <span className="stat-tile__label">{label}</span>
      <strong className="stat-tile__value">{value}</strong>
      {hint && <span className="stat-tile__hint">{hint}</span>}
    </div>
  );
}
