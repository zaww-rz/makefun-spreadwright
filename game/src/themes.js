// themes.js — the 12 painted places SPREADWRIGHT's forger copies, two scenes each.
// Every theme carries its own sky, ground, palette, sign words and object kinds,
// so each twin panel is recognisable at a glance even shrunk to a thumbnail.

export const FORGERY_TYPES = [
  'missing', 'added', 'recolor', 'shifted', 'resized', 'rotated',
  'pattern', 'count', 'swapped-pair', 'mirrored', 'text-changed', 'shadow-moved',
];

export const THEMES = [
  { id: 'harbour', name: 'Harbour', sign: 'PIER 9', sky: ['#7ec8e3', '#dff4fb'], ground: '#2e7fa8', floor: '#c9a86a',
    accent: '#e4572e', kinds: ['boat', 'lighthouse', 'crate', 'barrel', 'anchor', 'buoy', 'shell', 'gull', 'lantern', 'rope'],
    palette: ['#e4572e', '#f2b134', '#2a9d8f', '#e9f5ec', '#264653', '#ef476f'] },
  { id: 'bakery', name: 'Bakery', sign: 'FRESH BREAD', sky: ['#f7d9a0', '#fff3d6'], ground: '#b08968', floor: '#e6ccb2',
    accent: '#9c6644', kinds: ['bread', 'cake', 'cup', 'jar', 'wheat', 'oven', 'sign', 'basket', 'pretzel', 'milk'],
    palette: ['#d9a05b', '#b5651d', '#f4e1c1', '#e76f51', '#8ecae6', '#606c38'] },
  { id: 'clockshop', name: 'Clock Shop', sign: 'TIME & CO', sky: ['#cdb4db', '#f1e6f7'], ground: '#6d597a', floor: '#b5838d',
    accent: '#ffb703', kinds: ['clock', 'gear', 'key', 'bell', 'hourglass', 'pendulum', 'sign', 'lamp', 'book', 'candle'],
    palette: ['#ffb703', '#fb8500', '#8ecae6', '#e9c46a', '#6d597a', '#ef476f'] },
  { id: 'greenhouse', name: 'Greenhouse', sign: 'GLASS HOUSE', sky: ['#b7e4c7', '#ecfdf3'], ground: '#40916c', floor: '#95d5b2',
    accent: '#d90429', kinds: ['flower', 'plant', 'pot', 'mushroom', 'butterfly', 'watercan', 'tree', 'bee', 'sign', 'snail'],
    palette: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f78c6b', '#9b5de5'] },
  { id: 'nightmarket', name: 'Night Market', sign: 'NIGHT MARKET', sky: ['#1d3557', '#457b9d'], ground: '#14213d', floor: '#3a506b',
    accent: '#fca311', kinds: ['lantern', 'tent', 'balloon', 'star', 'moon', 'drum', 'mask', 'kite', 'sign', 'candle'],
    palette: ['#fca311', '#ef476f', '#06d6a0', '#ffd166', '#9b5de5', '#4cc9f0'] },
  { id: 'station', name: 'Station', sign: 'PLATFORM 4', sky: ['#a8dadc', '#f1faee'], ground: '#457b9d', floor: '#8d99ae',
    accent: '#e63946', kinds: ['train', 'sign', 'suitcase', 'lamp', 'clock', 'ticket', 'bench', 'hat', 'umbrella', 'bell'],
    palette: ['#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#e9c46a', '#6d597a'] },
  { id: 'library', name: 'Library', sign: 'QUIET PLEASE', sky: ['#e9d8a6', '#fefae0'], ground: '#7f5539', floor: '#b08968',
    accent: '#ae2012', kinds: ['book', 'lamp', 'globe', 'candle', 'key', 'scroll', 'chair', 'owl', 'sign', 'glasses'],
    palette: ['#ae2012', '#ee9b00', '#005f73', '#0a9396', '#94d2bd', '#9b2226'] },
  { id: 'workshop', name: 'Workshop', sign: 'FIX-IT SHOP', sky: ['#ced4da', '#f8f9fa'], ground: '#495057', floor: '#adb5bd',
    accent: '#f77f00', kinds: ['gear', 'wrench', 'hammer', 'toolbox', 'lamp', 'wheel', 'bolt', 'sign', 'robot', 'bucket'],
    palette: ['#f77f00', '#fcbf49', '#003049', '#d62828', '#8ecae6', '#606c38'] },
  { id: 'garden', name: 'Garden', sign: 'ROSE GARDEN', sky: ['#90e0a8', '#eafff1'], ground: '#2d6a4f', floor: '#74c69d',
    accent: '#ef476f', kinds: ['tree', 'flower', 'bee', 'butterfly', 'mushroom', 'bird', 'fence', 'watercan', 'sign', 'snail'],
    palette: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f78c6b', '#ffffff'] },
  { id: 'kitchen', name: 'Kitchen', sign: 'HOT SOUP', sky: ['#ffd6a5', '#fff8ec'], ground: '#9c6644', floor: '#ddb892',
    accent: '#d62828', kinds: ['kettle', 'cup', 'pot', 'bread', 'fish', 'jar', 'clock', 'chair', 'sign', 'bottle'],
    palette: ['#d62828', '#f77f00', '#fcbf49', '#2a9d8f', '#e9f5ec', '#6d597a'] },
  { id: 'observatory', name: 'Observatory', sign: 'STAR DOME', sky: ['#10002b', '#3c096c'], ground: '#240046', floor: '#5a189a',
    accent: '#ffea00', kinds: ['telescope', 'planet', 'star', 'moon', 'rocket', 'comet', 'sign', 'globe', 'candle', 'book'],
    palette: ['#ffea00', '#ff8500', '#4cc9f0', '#f72585', '#b8f2e6', '#e0aaff'] },
  { id: 'fishmarket', name: 'Fish Market', sign: 'FRESH FISH', sky: ['#8ecae6', '#e0fbfc'], ground: '#023047', floor: '#219ebc',
    accent: '#ffb703', kinds: ['fish', 'crab', 'crate', 'bucket', 'shell', 'anchor', 'sign', 'boat', 'gull', 'scale'],
    palette: ['#ffb703', '#fb8500', '#8ecae6', '#e76f51', '#2a9d8f', '#ef476f'] },
];

// 24 scenes: every theme twice, the second visit harder (more decoys, faster spread).
export const SCENES = THEMES.flatMap((theme, ti) => [0, 1].map((visit) => ({
  index: ti * 2 + visit,
  themeId: theme.id,
  name: `${theme.name} ${visit === 0 ? 'I' : 'II'}`,
  visit,
  seed: 7919 * (ti + 1) + 104729 * visit + 13,
  differences: 8,
  decoys: visit === 0 ? 34 : 42,
  timeLimit: visit === 0 ? 180 : 165,
  spreadSeconds: visit === 0 ? 46 : 36,
})));

export const TOTAL_SCENES = SCENES.length;
export const TOTAL_PLANTED = SCENES.reduce((sum, s) => sum + s.differences, 0);
export const TOTAL_THEMES = THEMES.length;
export const TOTAL_FORGERY_TYPES = FORGERY_TYPES.length;

export function themeById(id) {
  return THEMES.find((t) => t.id === id);
}
