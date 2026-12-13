// The menu fixed at the bottom of the screen, like in phone apps.
import { AREAS } from '../areas.js'

export default function BottomNav({ currentAreaId, onSelect }) {
  return (
    <nav className="bottom-nav">
      {AREAS.map((area) => (
        <button
          key={area.id}
          className={area.id === currentAreaId ? 'nav-item active' : 'nav-item'}
          style={{ '--area-color': area.color }}
          onClick={() => onSelect(area.id)}
        >
          <span className="nav-icon">{area.icon}</span>
          <span className="nav-label">{area.shortLabel || area.label}</span>
        </button>
      ))}
    </nav>
  )
}
