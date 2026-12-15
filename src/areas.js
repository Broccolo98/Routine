// Life areas ("sfere") are now user data, saved in storage.js.
// This file holds the starting areas and the choices offered when creating one.

// The areas every new user starts with. The ids match the old fixed areas,
// so projects created before this change stay in the right place.
export const DEFAULT_AREAS = [
  { id: 'work', name: 'Lavoro', icon: '💼', color: '#2563eb' },
  { id: 'life', name: 'Progetti di vita', icon: '🎯', color: '#f59e0b' },
  { id: 'hobby', name: 'Hobby', icon: '🎨', color: '#db2777' },
]

// Colors offered when creating or editing an area.
export const AREA_COLORS = [
  '#2563eb', '#0891b2', '#16a34a', '#65a30d', '#f59e0b',
  '#ea580c', '#dc2626', '#db2777', '#9333ea', '#64748b',
]

// Emoji suggestions (the user can also type their own).
export const AREA_ICONS = [
  '💼', '🎯', '🎨', '🏋️', '💰', '❤️', '🏠', '📚',
  '✈️', '🎵', '🍳', '🌱', '🧘', '👨‍👩‍👧', '🐶', '⭐',
]

export const PRIORITIES = [
  { id: 'low', label: 'Bassa' },
  { id: 'medium', label: 'Media' },
  { id: 'high', label: 'Alta' },
]
