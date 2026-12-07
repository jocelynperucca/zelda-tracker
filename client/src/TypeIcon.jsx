// A small icon for each item type, drawn on a 16×16 grid in the type's color
// (CSS sets `color: var(--tc)`). Purely decorative: the type's name is always
// written next to it, so screen readers skip the icon (aria-hidden).

const HEART = 'M8 14s-5.5-3.4-5.5-7.2A3 3 0 0 1 8 4.6a3 3 0 0 1 5.5 2.2C13.5 10.6 8 14 8 14z'

// [shapes drawn filled, shapes drawn as outlines]
const ICONS = {
  'Heart Piece': [['M8 4.6a3 3 0 0 0-5.5 2.2c0 1.5.9 2.9 2 4L8 8.2z'], [HEART]], // a quarter filled
  'Heart Container': [[HEART], []],
  Bottle: [['M6.5 1.5h3v2.2c0 .4.2.8.5 1.1C11.2 6 12 7.4 12 9v4a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 4 13V9c0-1.6.8-3 2-4.2.3-.3.5-.7.5-1.1z'], []],
  Song: [['M7 2.2l5-1v3l-3.5.7v6.6a2.5 2.5 0 1 1-1.5-2.3z'], []],
  'Quest Item': [['M4.5 2.5h7L14 6l-6 8-6-8z'], ['M2 6h12M6 2.5L8 14l2-11.5']],
  'Inventory Item': [['M3 5.5h10l-1 8.5H4z'], ['M5.5 5.5V4.5a2.5 2.5 0 0 1 5 0v1']],
  Equipment: [['M8 1.5l5.5 2v4.2c0 3.4-2.3 5.8-5.5 6.8-3.2-1-5.5-3.4-5.5-6.8V3.5z'], []],
  Upgrade: [['M8 4l3.5 4H9.3v4H6.7V8H4.5z'], ['M8 1.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13z']],
  Mask: [['M2 4.5C4 3.5 6 3 8 3s4 .5 6 1.5c0 4.2-2.5 8.5-6 8.5S2 8.7 2 4.5zM4.6 6.4c.8-.5 1.8-.5 2.4.2-.7.8-1.7.9-2.4-.2zM11.4 6.4c-.8-.5-1.8-.5-2.4.2.7.8 1.7.9 2.4-.2z'], []],
  'Triforce Shard': [['M8 2.5l6 10.5H2z'], []],
  'Treasure Chart': [[], ['M3 3h8.5a1.5 1.5 0 0 1 1.5 1.5V13H4.5A1.5 1.5 0 0 1 3 11.5z', 'M7 6.5l3 3M10 6.5l-3 3']],
  'Goddess Cube': [[], ['M8 1.8l5.5 3.1v6.2L8 14.2l-5.5-3.1V4.9z', 'M2.5 4.9L8 8l5.5-3.1M8 8v6.2']],
  'Gratitude Crystal': [['M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3l-3.8 2 .7-4.3-3.1-3 4.3-.6z'], []],
  'Hidden Skill': [['M13.8 2.2l-.9 3.3-6.4 6.4-1.4-1.4 6.4-6.4z'], ['M3.6 9.4l3 3M4.6 11.4l-2.4 2.4']],
  'Poe Soul': [['M8 1.5c1.5 2.3 4.5 4 4.5 7.3A4.5 4.5 0 0 1 3.5 8.8C3.5 6.5 5 5.5 5.5 3.8c.8 1 1 2 1 3 .8-.7 1.5-2.6 1.5-5.3z'], []],
  'Golden Bug': [['M8 4.8c2.5 0 4 2 4 4.7S10.3 14 8 14s-4-1.9-4-4.5S5.5 4.8 8 4.8zM6.5 3.6a1.5 1.5 0 0 1 3 0v1H6.5z'], ['M6.8 2.6L5.4 1.2M9.2 2.6l1.4-1.4M8 6v7.5']],
  Shrine: [['M2.5 14V8.5a5.5 5.5 0 0 1 11 0V14zM6.5 14v-3a1.5 1.5 0 0 1 3 0v3z'], ['M1.5 14h13']], // a domed shrine with a door
  'Sheikah Tower': [['M6.2 14.5l.9-9h1.8l.9 9z'], ['M4 5.5h8M5.5 3h5M8 1v2']], // a tall tower with a platform on top
  'Champion Ability': [['M8 1.5l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5z'], []], // a four-point sparkle
  Memory: [['M3.5 12l3.2-4 2.3 2.6 1.6-1.8L13 12z'], ['M2 3.5h12v9.5H2z', 'M10.5 6a.5.5 0 1 0 0 .01']], // a photo of a landscape
  'Gold Skulltula': [['M8 5a3 3 0 1 1 0 6a3 3 0 0 1 0-6z'], ['M5.4 6.6L2 4.6M5 8H1.5M5.4 9.4L2 11.4M10.6 6.6L14 4.6M11 8h3.5M10.6 9.4L14 11.4']],
}

function TypeIcon({ type, size = 14 }) {
  const [filled, outlined] = ICONS[type] ?? [['M8 3a5 5 0 1 1 0 10A5 5 0 0 1 8 3z'], []] // unknown type: a dot
  return (
    <svg className="type-icon" viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" focusable="false">
      {filled.map((d) => <path key={d} d={d} fill="currentColor" fillRule="evenodd" />)}
      {outlined.map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  )
}

export default TypeIcon
