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
    case 'warforged':
      return {
        skinColor: ['78716c', '57534e', '8a8f98'],
        hairProbability: 0,
        earringsProbability: 0,
        glassesProbability: 0,
      }
    case 'goliath':
      return {
        skinColor: ['a8a29e', '9ca3af', '78716c'],
        earringsProbability: 0,
      }
    case 'firbolg':
      return {
        skinColor: ['9fb4c7', '8aa1b1', 'a5b4c3'],
      }
    case 'tabaxi':
      return {
        skinColor: ['d6a35c', 'b7793d', '8b5a2b'],
        glassesProbability: 0,
      }
    case 'triton':
      return {
        skinColor: ['5b9bd5', '4a8fb8', '6fb3c9'],
      }
    case 'drow':
      return { skinColor: ['3b3355', '2e2a44', '4b4466'], hairColor: ['f5f5f4', 'e7e5e4'] }
    case 'goblin':
      return { skinColor: ['7a9a3a', '8aa84a', '6b8f2e'] }
    case 'hobgoblin':
      return { skinColor: ['c2552d', 'b45309', 'a3442a'] }
    case 'bugbear':
      return { skinColor: ['8b5a2b', '7c4a1e', '9a6a3a'] }
    case 'lizardfolk':
      return { skinColor: ['4d7c4a', '3f6b3c', '5f8f4f'], hairProbability: 0, earringsProbability: 0 }
    case 'fire-genasi':
      return { skinColor: ['7f1d1d', 'b45309', '9a3412'], hairColor: ['f97316', 'ef4444', 'facc15'] }
    case 'earth-genasi':
      return { skinColor: ['78716c', '8b7d6b', '6b5e4f'] }
    case 'minotaur':
      return { skinColor: ['6b4423', '5a3a1e', '7c5230'], glassesProbability: 0 }
    case 'satyr':
      return { skinColor: ['e0b48a', 'd9a066', 'c98d5a'] }
    case 'aasimar':
      return {
        skinColor: ['f5deb3', 'f2d3a0', 'e9c98f'],
        hairColor: ['f5f5f4', 'fde68a', 'e7e5e4'],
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
