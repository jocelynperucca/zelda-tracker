// Item types: the order they're listed in, and the CSS class that gives each one its color.
export const TYPE_ORDER = [
  'Heart Piece', 'Heart Container', 'Bottle', 'Song',
  'Quest Item', 'Inventory Item', 'Equipment', 'Upgrade',
  'Shrine', 'Sheikah Tower', 'Champion Ability', 'Memory',
  'Mask', 'Triforce Shard', 'Treasure Chart', 'Goddess Cube', 'Gratitude Crystal', 'Hidden Skill', 'Poe Soul', 'Golden Bug', 'Gold Skulltula',
]
export const typeRank = (type) => (TYPE_ORDER.includes(type) ? TYPE_ORDER.indexOf(type) : TYPE_ORDER.length)
// "Heart Piece" -> "type-heart-piece" (see the .type-* rules in App.css)
export const typeClass = (type) => 'type-' + type.toLowerCase().replace(/[^a-z]+/g, '-')
