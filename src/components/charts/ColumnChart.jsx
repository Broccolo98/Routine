// A column chart drawn with SVG (no chart library needed).
// - one series, one color; columns grow from a single baseline
// - thin columns (max 24px) with 4px rounded tops
// - optional dashed goal line with its name and number
// - tap/hover a column to see its exact value; a table view below
import { useEffect, useRef, useState } from 'react'

const HEIGHT = 200
const PAD = { top: 16, right: 12, bottom: 28, left: 40 }

// Round axis steps: 1, 2, 5, 10, 20, 50…
function niceTicks(max) {
  if (!(max > 0)) return [0, 1]
  const rough = max / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)
  const ticks = []
  for (let v = 0; v <= max + step * 0.001; v += step) ticks.push(v)
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step)
  return ticks
}

// Rounded top corners, square at the baseline.
function columnPath(x, y, w, h) {
  const r = Math.min(4, w / 2, h)
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

// Keeps track of an element's width so the chart fits any screen.
function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(320)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

/**
 * points:   [{ label, fullLabel, value }]   value in the data's own unit
 * toAxis:   value → number shown on the axis (e.g. minutes → hours)
 * axisText: axis number → text ("10 h")
 * valueText: value → text for tooltip and table ("7 h 30 min")
 * goal:     { value, label } or null
 */
export default function ColumnChart({ points, color, toAxis = (v) => v, axisText = String, valueText = String, goal, title }) {
  const [ref, width] = useWidth()
  const [active, setActive] = useState(null)

  const values = points.map((p) => toAxis(p.value))
  const goalAxis = goal ? toAxis(goal.value) : 0
  const ticks = niceTicks(Math.max(...values, goalAxis))
  const top = ticks[ticks.length - 1]

  const plotW = Math.max(0, width - PAD.left - PAD.right)
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const band = plotW / points.length
  const barW = Math.min(24, band * 0.6)
  // On narrow screens, label every other column (always the most recent one).
  const labelEvery = band < 44 ? 2 : 1
  const y = (v) => PAD.top + plotH - (v / top) * plotH

  const activePoint = active != null ? points[active] : null
  const tooltipX = active != null ? PAD.left + band * active + band / 2 : 0

  return (
    <div className="chart">
      <div className="chart-plot" ref={ref} onMouseLeave={() => setActive(null)}>
        <svg width={width} height={HEIGHT} role="img" aria-label={title}>
          {/* gridlines and axis numbers */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
              <text x={PAD.left - 6} y={y(t)} className="axis-text" textAnchor="end" dominantBaseline="middle">
                {axisText(t)}
              </text>
            </g>
          ))}

          {/* columns */}
          {points.map((p, i) => {
            const v = toAxis(p.value)
            const h = (v / top) * plotH
            const x = PAD.left + band * i + (band - barW) / 2
            return (
              <g key={i}>
                {h > 0 && (
                  <path
                    d={columnPath(x, y(v), barW, h)}
                    fill={color}
                    opacity={active == null || active === i ? 1 : 0.45}
                  />
                )}
                {(points.length - 1 - i) % labelEvery === 0 && (
                  <text x={x + barW / 2} y={HEIGHT - 8} className="axis-text" textAnchor="middle">
                    {p.label}
                  </text>
                )}
                {/* invisible, larger tap/hover area */}
                <rect
                  x={PAD.left + band * i}
                  y={PAD.top}
                  width={band}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => setActive(active === i ? null : i)}
                />
              </g>
            )
          })}

          {/* goal line: over the columns, with its name and number */}
          {goal && (
            <g pointerEvents="none">
              <line x1={PAD.left} x2={width - PAD.right} y1={y(goalAxis)} y2={y(goalAxis)} className="goal-line" />
              <text x={width - PAD.right} y={y(goalAxis) - 5} className="goal-text-svg" textAnchor="end">
                {goal.label}
              </text>
            </g>
          )}
        </svg>

        {activePoint && (
          <div className="chart-tooltip" style={{ left: Math.min(Math.max(tooltipX, 70), width - 70) }}>
            <span className="tooltip-label">{activePoint.fullLabel ?? activePoint.label}</span>
            <strong>{valueText(activePoint.value)}</strong>
          </div>
        )}
      </div>

      <details className="chart-table">
        <summary>Mostra come tabella</summary>
        <table>
          <tbody>
            {points.map((p, i) => (
              <tr key={i}>
                <td>{p.fullLabel ?? p.label}</td>
                <td>{valueText(p.value)}</td>
              </tr>
            ))}
            {goal && (
              <tr>
                <td>{goal.label}</td>
                <td>{valueText(goal.value)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </details>
    </div>
  )
}
