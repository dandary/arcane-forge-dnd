import { createAvatar } from '@dicebear/core'
import * as adventurer from '@dicebear/adventurer'

/** Стабильный seed из данных персонажа — один и тот же герой даёт тот же облик. */
export function identityPortraitSeed(name, raceId, classId, backgroundId) {
  const raw = `${name.trim().toLowerCase() || 'unnamed'}|${raceId}|${classId}|${backgroundId}`
  let h = 2166136261
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return `codex-${(h >>> 0).toString(16)}`
}

export function randomPortraitSeed() {
  return `roll-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`
}

/** Доп. опции Adventurer под расу (hex без #). Оверлеи — в RacePortrait.jsx. */
function adventurerRaceLayer(raceId) {
  switch (raceId) {
    case 'aarakocra':
      return {
        skinColor: ['ddb892', 'cd9777', 'c99854'],
        hairProbability: 0,
        earringsProbability: 0,
        glassesProbability: 0,
      }
    case 'cambion':
      return {
        skinColor: ['5c1010', '7f1d1d', 'b42323'],
        earringsProbability: 0,
        glassesProbability: 0,
      }
    case 'tiefling':
      return {
        skinColor: ['991b1b', 'b91c1c', 'dc2626'],
        earringsProbability: 0,
        glassesProbability: 0,
      }
    case 'dragonborn':
      return {
        skinColor: ['b45309', 'ca8a04', '78716c'],
      }
    case 'half-orc':
      return {
        skinColor: ['84a867', '6b8f56', '57534e'],
      }
    default:
      return {}
  }
}

/** SVG как data URI: DiceBear Adventurer + расовые палитры где заданы. */
export function buildPortraitDataUri(seed, raceId = 'human') {
  const racial = adventurerRaceLayer(raceId)
  return createAvatar(adventurer, {
    seed: String(seed || 'wanderer'),
    size: 320,
    radius: 14,
    backgroundColor: ['292524', '1c1410'],
    backgroundType: ['gradientLinear'],
    scale: 96,
    ...racial,
  }).toDataUri()
}
