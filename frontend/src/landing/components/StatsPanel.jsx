const STATS = [
  { value: '90 DAYS', label: 'Learning Journey' },
  { value: '18 MODULES', label: 'Complete Curriculum' },
  { value: '54 LABS', label: 'Hands-on Experiments' },
];

export default function StatsPanel() {
  return (
    <div
      className="cp-stats-panel cp-anim-up cp-anim-delay-4"
      role="region"
      aria-label="Program Specifications"
    >
      {STATS.map((stat) => (
        <div key={stat.value} className="cp-stat-item">
          <div className="cp-stat-value">{stat.value}</div>
          <div className="cp-stat-label">{stat.label}</div>
        </div>
      ))}
    </div>
  );
}
