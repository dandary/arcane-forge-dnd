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

/** Порядок, в котором подставляются гибкие +1 по умолчанию. */
const FLEX_PRIORITY = ['dex', 'con', 'str', 'wis', 'int', 'cha']

/** Характеристики, доступные для гибкого +1 (кроме тех, что уже дают фиксированный бонус расы). */
export function flexOptionsFor(race) {
  const fixed = Object.keys(race?.bonuses ?? {})
  return ABILITIES.filter((a) => !fixed.includes(a))
}

/** Гибкие бонусы по умолчанию: полуэльф — ЛВК и ТЕЛ, кованый — ЛВК. */
export function flexDefaultsFor(race) {
  const allowed = flexOptionsFor(race)
  return FLEX_PRIORITY.filter((a) => allowed.includes(a)).slice(0, race?.flexible ?? 0)
}

/** Merge racial bonuses + optional flexible +1 (полуэльф, кованый) */
export function racialBonuses(race, halfElfExtras = []) {
  const out = { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }
  if (!race) return out
  Object.entries(race.bonuses ?? {}).forEach(([k, v]) => {
    out[k] += v
  })
  if (race.flexible && halfElfExtras.length) {
    const seen = new Set()
    const allowed = flexOptionsFor(race)
    halfElfExtras.slice(0, race.flexible).forEach((ab) => {
      if (ab && allowed.includes(ab) && !seen.has(ab)) {
        seen.add(ab)
        out[ab] += 1
      }
    })
  }
  return out
}

/**
 * КБ = доспех + Ловкость (с ограничением доспеха) + расовый бонус (кованый).
 * Без доспеха раса с естественной бронёй (людоящер) берёт лучшее из 10 и её значения.
 */
export function computeAc(armor, dexScore, race = null) {
  const dexMod = abilityMod(dexScore)
  const unarmored = !armor || armor.id === 'none'
  let base
  if (unarmored) {
    base = Math.max(10, race?.naturalArmor ?? 10) + dexMod
  } else {
    const capped =
      armor.dexCap === null ? dexMod : Math.min(dexMod, armor.dexCap)
    base = armor.baseAc + capped
  }
  return base + (race?.acBonus ?? 0)
}
