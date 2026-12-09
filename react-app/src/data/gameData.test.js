import { describe, expect, it } from 'vitest'
import {
  ABILITIES,
  ABILITY_LABELS,
  ABILITY_SHORT,
  SKILL_LIST,
  RACES,
  CLASSES,
  BACKGROUNDS,
  ARMOR,
  STANDARD_ARRAY,
} from './gameData'

const skillKeys = SKILL_LIST.map((s) => s.key)
const unique = (arr) => new Set(arr).size === arr.length

describe('характеристики и навыки', () => {
  it('шесть характеристик, у каждой есть полное и короткое название', () => {
    expect(ABILITIES).toHaveLength(6)
    ABILITIES.forEach((a) => {
      expect(ABILITY_LABELS[a]).toBeTruthy()
      expect(ABILITY_SHORT[a]).toHaveLength(3)
    })
  })

  it('18 навыков с уникальными ключами, каждый привязан к характеристике', () => {
    expect(SKILL_LIST).toHaveLength(18)
    expect(unique(skillKeys)).toBe(true)
    SKILL_LIST.forEach((s) => expect(ABILITIES).toContain(s.ability))
  })

  it('стандартный массив: 15, 14, 13, 12, 10, 8', () => {
    expect(STANDARD_ARRAY).toEqual([15, 14, 13, 12, 10, 8])
  })
})

describe('расы', () => {
  it('30 рас с уникальными id и названиями', () => {
    expect(RACES).toHaveLength(30)
    expect(unique(RACES.map((r) => r.id))).toBe(true)
    expect(unique(RACES.map((r) => r.name))).toBe(true)
  })

  it.each(RACES.map((r) => [r.name, r]))('%s: заполнены все текстовые поля', (_, r) => {
    expect(r.tagline.length).toBeGreaterThan(10)
    expect(r.description.length).toBeGreaterThan(200)
    expect(r.features.length).toBeGreaterThan(0)
  })

  it.each(RACES.map((r) => [r.name, r]))('%s: скорость 25–35 фт., кратна 5', (_, r) => {
    expect(r.speed).toBeGreaterThanOrEqual(25)
    expect(r.speed).toBeLessThanOrEqual(35)
    expect(r.speed % 5).toBe(0)
  })

  // По правилам 5e у большинства рас бонусы в сумме дают +3.
  // Исключения: человек (+1 ко всем = 6), горный дварф (+2/+2) и полуэльф (+2 и два +1) — по 4.
  const BONUS_TOTAL_EXCEPTIONS = { human: 6, 'mountain-dwarf': 4, 'half-elf': 4 }

  it.each(RACES.map((r) => [r.name, r]))('%s: бонусы к существующим характеристикам, верная сумма', (_, r) => {
    Object.entries(r.bonuses).forEach(([k, v]) => {
      expect(ABILITIES).toContain(k)
      expect(v).toBeGreaterThan(0)
    })
    const fixed = Object.values(r.bonuses).reduce((a, b) => a + b, 0)
    const total = fixed + (r.flexible ?? 0)
    expect(total).toBe(BONUS_TOTAL_EXCEPTIONS[r.id] ?? 3)
  })

  it('расовые навыки — только существующие', () => {
    RACES.filter((r) => r.skills).forEach((r) => {
      r.skills.forEach((k) => expect(skillKeys).toContain(k))
    })
  })

  it('особые правила: кованый +1 КБ, людоящер — естественная броня 13', () => {
    expect(RACES.find((r) => r.id === 'warforged').acBonus).toBe(1)
    expect(RACES.find((r) => r.id === 'lizardfolk').naturalArmor).toBe(13)
  })

  it('гибкий бонус есть только у полуэльфа (2) и кованого (1)', () => {
    const flex = Object.fromEntries(RACES.filter((r) => r.flexible).map((r) => [r.id, r.flexible]))
    expect(flex).toEqual({ 'half-elf': 2, warforged: 1 })
  })
})

describe('классы', () => {
  it('12 классов с уникальными id', () => {
    expect(CLASSES).toHaveLength(12)
    expect(unique(CLASSES.map((c) => c.id))).toBe(true)
  })

  it.each(CLASSES.map((c) => [c.name, c]))('%s: кость хитов, два спасброска, навыки из списка', (_, c) => {
    expect([6, 8, 10, 12]).toContain(c.hitDie)
    expect(c.saves).toHaveLength(2)
    c.saves.forEach((s) => expect(ABILITIES).toContain(s))
    c.skills.forEach((k) => expect(skillKeys).toContain(k))
    expect(c.skillCount).toBeGreaterThanOrEqual(2)
    expect(c.skills.length).toBeGreaterThan(c.skillCount)
  })

  it('кости хитов по классам: варвар d12, волшебник d6, воин d10', () => {
    const hd = (id) => CLASSES.find((c) => c.id === id).hitDie
    expect(hd('barbarian')).toBe(12)
    expect(hd('wizard')).toBe(6)
    expect(hd('fighter')).toBe(10)
  })
})

describe('предыстории и доспехи', () => {
  it.each(BACKGROUNDS.map((b) => [b.name, b]))('%s: два разных навыка из списка', (_, b) => {
    expect(b.skills).toHaveLength(2)
    expect(unique(b.skills)).toBe(true)
    b.skills.forEach((k) => expect(skillKeys).toContain(k))
  })

  it('доспехи упорядочены по КБ, у тяжёлых ограничение Ловкости 0', () => {
    const acs = ARMOR.map((a) => a.baseAc)
    expect(acs).toEqual([...acs].sort((a, b) => a - b))
    ;['chain-mail', 'splint', 'plate'].forEach((id) => {
      expect(ARMOR.find((a) => a.id === id).dexCap).toBe(0)
    })
  })
})
