// The three life areas. Each has an id (used in code), an Italian label
// (shown on screen), an icon and a color.
export const AREAS = [
  { id: 'work', label: 'Lavoro', icon: '💼', color: '#2563eb' },
  { id: 'life', label: 'Progetti di vita', shortLabel: 'Progetti', icon: '🎯', color: '#16a34a' },
  { id: 'hobby', label: 'Hobby', icon: '🎨', color: '#db2777' },
]

export const PRIORITIES = [
  { id: 'low', label: 'Bassa' },
  { id: 'medium', label: 'Media' },
  { id: 'high', label: 'Alta' },
]

export function getArea(id) {
  return AREAS.find((a) => a.id === id)
}
