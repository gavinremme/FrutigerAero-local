import './GardenBar.css'

function RpgBar({ label, icon, value, max, unit, colorClass, isActive }) {
  const percentage = max > 0 ? Math.min((value / max) * 100, 100) : 0
  const isHigh = percentage > 80
  const displayVal = value !== null ? `${value}${unit}` : '—'

  return (
    <div className={`rpg-stat ${colorClass}`}>
      <div className="rpg-stat-header">
        <span className="rpg-stat-icon">{icon}</span>
        <span className="rpg-stat-label">{label}</span>
        <span className={`rpg-stat-value ${isActive ? 'active' : ''}`}>{displayVal}</span>
      </div>
      <div className="rpg-bar-track">
        <div
          className={`rpg-bar-fill ${isHigh ? 'high' : ''}`}
          style={{ width: `${percentage}%` }}
        />
        {/* Gloss shine overlay — Frutiger Aero signature */}
        <div className="rpg-bar-gloss" />
      </div>
    </div>
  )
}

function GardenBar({ metrics, isGenerating }) {
  const tps = metrics.tokensPerSec

  return (
    <div className="garden-bar">
      <div className="grove-title">
        <span className="grove-icon">🌿</span>
        <span>The Grove</span>
      </div>

      <div className="grove-stats">
        <RpgBar
          label="CPU"
          icon="❤️"
          value={metrics.cpu}
          max={100}
          unit="%"
          colorClass="bar-health"
        />

        <RpgBar
          label="RAM"
          icon="💧"
          value={metrics.ramUsed !== null ? Math.round(metrics.ramUsed * 10) / 10 : null}
          max={metrics.ramTotal}
          unit={` / ${metrics.ramTotal}GB`}
          colorClass="bar-mana"
        />

        {metrics.gpuUsage !== null && (
          <RpgBar
            label="GPU"
            icon="✨"
            value={metrics.gpuUsage}
            max={100}
            unit="%"
            colorClass="bar-spirit"
          />
        )}

        <RpgBar
          label="Tokens/sec"
          icon="⚡"
          value={tps > 0 ? tps : null}
          max={60}
          unit=" t/s"
          colorClass="bar-stamina"
          isActive={isGenerating}
        />
      </div>
    </div>
  )
}

export default GardenBar
