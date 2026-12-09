import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  abilityMod,
  formatMod,
  pointBuyCost,
  totalPointBuyCost,
  roll4d6DropLowest,
  rollSixScores,
  racialBonuses,
  flexOptionsFor,
  flexDefaultsFor,
  computeAc,
} from './mechanics'
import { ARMOR, RACES, ABILITIES } from '../data/gameData'

const armor = (id) => ARMOR.find((a) => a.id === id)
const race = (id) => RACES.find((r) => r.id === id)
const all = (v) => Object.fromEntries(ABILITIES.map((a) => [a, v]))

describe('abilityMod — модификатор характеристики', () => {
  it.each([
    [1, -5],
    [3, -4],
    [8, -1],
    [9, -1],
    [10, 0],
    [11, 0],
    [12, 1],
    [15, 2],
    [16, 3],
    [17, 3],
    [20, 5],
    [30, 10],
  ])('значение %i → %i', (score, mod) => {
    expect(abilityMod(score)).toBe(mod)
  })

  it('принимает строку с числом', () => {
    expect(abilityMod('14')).toBe(2)
  })
})

describe('formatMod — запись модификатора', () => {
  it.each([
    [0, '+0'],
    [3, '+3'],
    [-1, '-1'],
  ])('%i → %s', (m, text) => {
    expect(formatMod(m)).toBe(text)
  })
})

describe('pointBuyCost — стоимость покупки очков', () => {
  it.each([
    [8, 0],
    [9, 1],
    [10, 2],
    [11, 3],
    [12, 4],
    [13, 5],
    [14, 7],
    [15, 9],
  ])('значение %i стоит %i', (score, cost) => {
    expect(pointBuyCost(score)).toBe(cost)
  })

  it.each([7, 16, 0, 'abc'])('недопустимое значение %s стоит бесконечно', (score) => {
    expect(pointBuyCost(score)).toBe(Infinity)
  })

  it('totalPointBuyCost: все 8 — 0 очков', () => {
    expect(totalPointBuyCost(all(8))).toBe(0)
  })

  it('totalPointBuyCost: 15/15/15/8/8/8 — ровно 27 очков', () => {
    expect(totalPointBuyCost({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBe(27)
  })

  it('totalPointBuyCost: стандартный массив стоит 27 очков', () => {
    expect(totalPointBuyCost({ str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 })).toBe(27)
  })
})

describe('броски 4d6 с отбрасыванием меньшего', () => {
  afterEach(() => vi.restoreAllMocks())

  it('минимум: все кубы 1 → 3', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(roll4d6DropLowest()).toBe(3)
  })

  it('максимум: все кубы 6 → 18', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999)
    expect(roll4d6DropLowest()).toBe(18)
  })

  it('отбрасывает наименьший куб: 1, 6, 5, 4 → 15', () => {
    const values = [0, 5 / 6, 4 / 6, 3 / 6]
    vi.spyOn(Math, 'random').mockImplementation(() => values.shift())
    expect(roll4d6DropLowest()).toBe(15)
  })

  it('1000 случайных бросков всегда в диапазоне 3–18', () => {
    for (let i = 0; i < 1000; i++) {
      const v = roll4d6DropLowest()
      expect(v).toBeGreaterThanOrEqual(3)
      expect(v).toBeLessThanOrEqual(18)
    }
  })

  it('rollSixScores возвращает все шесть характеристик', () => {
    const scores = rollSixScores()
    expect(Object.keys(scores).sort()).toEqual([...ABILITIES].sort())
  })
})

describe('racialBonuses — расовые бонусы', () => {
  it('без расы — все нули', () => {
    expect(racialBonuses(null)).toEqual(all(0))
  })

  it('человек: +1 ко всем', () => {
    expect(racialBonuses(race('human'))).toEqual(all(1))
  })

  it('горный дварф: +2 СИЛ, +2 ТЕЛ', () => {
    expect(racialBonuses(race('mountain-dwarf'))).toMatchObject({ str: 2, con: 2, dex: 0 })
  })

  it('полуэльф: +2 ХАР и два разных гибких +1', () => {
    expect(racialBonuses(race('half-elf'), ['dex', 'wis'])).toEqual({
      ...all(0),
      cha: 2,
      dex: 1,
      wis: 1,
    })
  })

  it('полуэльф: одинаковые гибкие бонусы не складываются', () => {
    expect(racialBonuses(race('half-elf'), ['con', 'con']).con).toBe(1)
  })

  it('полуэльф: Харизму нельзя взять гибким бонусом', () => {
    expect(racialBonuses(race('half-elf'), ['cha', 'dex']).cha).toBe(2)
  })

  it('кованый: +2 ТЕЛ и только один гибкий +1', () => {
    expect(racialBonuses(race('warforged'), ['str', 'dex'])).toEqual({ ...all(0), con: 2, str: 1 })
  })

  it('гибкие бонусы игнорируются у рас без гибкого бонуса', () => {
    expect(racialBonuses(race('goblin'), ['str'])).toMatchObject({ str: 0, dex: 2, con: 1 })
  })

  it('неизвестная характеристика игнорируется', () => {
    expect(racialBonuses(race('half-elf'), ['luck', 'dex'])).toMatchObject({ dex: 1 })
  })
})

describe('гибкие бонусы: варианты и значения по умолчанию', () => {
  it('полуэльф: варианты без Харизмы', () => {
    expect(flexOptionsFor(race('half-elf'))).toEqual(['str', 'dex', 'con', 'int', 'wis'])
  })

  it('кованый: варианты без Телосложения', () => {
    expect(flexOptionsFor(race('warforged'))).not.toContain('con')
  })

  it('по умолчанию: полуэльф — ЛВК и ТЕЛ, кованый — ЛВК', () => {
    expect(flexDefaultsFor(race('half-elf'))).toEqual(['dex', 'con'])
    expect(flexDefaultsFor(race('warforged'))).toEqual(['dex'])
  })

  it('у рас без гибкого бонуса значений по умолчанию нет', () => {
    expect(flexDefaultsFor(race('human'))).toEqual([])
  })
})

describe('computeAc — класс брони', () => {
  it('без доспеха: 10 + ЛВК', () => {
    expect(computeAc(armor('none'), 14)).toBe(12)
  })

  it('без объекта доспеха: 10 + ЛВК', () => {
    expect(computeAc(null, 8)).toBe(9)
  })

  it('лёгкий доспех: полная Ловкость', () => {
    expect(computeAc(armor('studded'), 18)).toBe(16)
  })

  it('средний доспех: Ловкость ограничена +2', () => {
    expect(computeAc(armor('chain-shirt'), 18)).toBe(15)
    expect(computeAc(armor('half-plate'), 12)).toBe(16)
  })

  it('тяжёлый доспех при положительной Ловкости: Ловкость не добавляется', () => {
    expect(computeAc(armor('plate'), 16)).toBe(18)
  })

  it('кованый: +1 к КБ в любом доспехе', () => {
    expect(computeAc(armor('plate'), 10, race('warforged'))).toBe(19)
    expect(computeAc(armor('none'), 14, race('warforged'))).toBe(13)
  })

  it('людоящер без доспеха: 13 + ЛВК', () => {
    expect(computeAc(armor('none'), 14, race('lizardfolk'))).toBe(15)
  })

  it('людоящер в доспехе: естественная броня не действует', () => {
    expect(computeAc(armor('leather'), 14, race('lizardfolk'))).toBe(13)
  })

  // Известные дефекты из qa/bug-reports.md: тест описывает правильное поведение
  // и помечен it.fails, пока баг не исправлен.
  it.fails('BUG-02: тяжёлый доспех не уменьшается при отрицательной Ловкости', () => {
    expect(computeAc(armor('plate'), 8)).toBe(18)
  })
})
