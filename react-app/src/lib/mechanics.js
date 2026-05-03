import { ABILITIES } from '../data/gameData'

export function abilityMod(score) {
  return Math.floor((Number(score) - 10) / 2)
}

export function formatMod(m) {
  return m >= 0 ? `+${m}` : `${m}`
}

export function pointBuyCost(score) {
  const n = Number(score)
  const table = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 }
  return table[n] ?? Infinity
}

export function totalPointBuyCost(scores) {
  return ABILITIES.reduce((sum, k) => sum + pointBuyCost(scores[k]), 0)
}

export function roll4d6DropLowest() {
  const dice = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6) + 1)
  dice.sort((a, b) => b - a)
  return dice[0] + dice[1] + dice[2]
}

export function rollSixScores() {
  const scores = {}
  ABILITIES.forEach((ab) => {
    scores[ab] = roll4d6DropLowest()
  })
  return scores
}

/** Merge racial bonuses + optional half-elf flexible +1/+1 */
export function racialBonuses(race, halfElfExtras = []) {
  const out = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }
  if (!race) return out
  Object.entries(race.bonuses ?? {}).forEach(([k, v]) => {
    out[k] += v
  })
  if (race.flexible && halfElfExtras.length) {
    const seen = new Set()
    halfElfExtras.forEach((ab) => {
      if (ab && ABILITIES.includes(ab) && !seen.has(ab)) {
        seen.add(ab)
        out[ab] += 1
      }
    })
  }
  return out
}

export function computeAc(armor, dexScore) {
  if (!armor) return 10 + abilityMod(dexScore)
  const dexMod = abilityMod(dexScore)
  const capped =
    armor.dexCap === null ? dexMod : Math.min(dexMod, armor.dexCap)
  return armor.baseAc + capped
}
