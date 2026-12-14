export default function StatCard({ label, value, helper, icon: Icon, color, bg }) {
  return (
    <div className="card stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {helper && <div className="stat-helper">{helper}</div>}
      </div>
      {Icon && (
        <div
          className="stat-icon"
          style={{ color, backgroundColor: bg }}
          aria-hidden="true"
        >
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
