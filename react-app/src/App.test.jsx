import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

// Порядок выпадающих списков на странице
const RACE = 0
const CLASS = 1
const BACKGROUND = 2

function setup() {
  const user = userEvent.setup()
  render(<App />)
  return { user }
}

const selects = () => screen.getAllByRole('combobox')
const armorSelect = () =>
  selects().find((s) => within(s).queryByRole('option', { name: 'Латы' }))
const sheetValue = (label) => screen.getByText(label).nextElementSibling.textContent
const abilityRow = (short) => screen.getByText(short).parentElement
const baseValue = (row) => row.querySelector('span.w-8').textContent
const skillLine = (label) =>
  screen.getAllByText(label).map((el) => el.closest('li')).find(Boolean)

describe('загрузка страницы', () => {
  it('показывает заголовок и все разделы', () => {
    setup()
    expect(screen.getByRole('heading', { name: 'Арканная кузня' })).toBeInTheDocument()
    ;['Личность', 'Происхождение и кровь', 'Характеристики', 'Владение навыками', 'Свиток персонажа'].forEach(
      (h) => expect(screen.getByRole('heading', { name: h })).toBeInTheDocument(),
    )
  })

  it('в списке 30 рас, 12 классов и 8 предысторий', () => {
    setup()
    expect(within(selects()[RACE]).getAllByRole('option')).toHaveLength(30)
    expect(within(selects()[CLASS]).getAllByRole('option')).toHaveLength(12)
    expect(within(selects()[BACKGROUND]).getAllByRole('option')).toHaveLength(8)
  })

  it('по умолчанию: высший эльф, воин, солдат, кольчужная рубаха — КБ 15, хиты 11', () => {
    setup()
    // ЛВК 14 + 2 (эльф) = 16 → +3, но средний доспех ограничивает +2: 13 + 2 = 15
    expect(sheetValue('Класс брони')).toBe('15')
    // d10 + ТЕЛ 13 (+1)
    expect(sheetValue('Хиты (1 ур.)')).toBe('11')
    expect(sheetValue('Бонус мастерства')).toBe('+2')
  })
})

describe('выбор расы', () => {
  it('показывает описание, скорость и бонусы расы', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[RACE], 'warforged')
    expect(screen.getByText(/Кованые созданы как солдаты для Последней войны/)).toBeInTheDocument()
    expect(screen.getByText(/Скорость 30 фт\. · Телосложение \+2 · \+1 на выбор ×1/)).toBeInTheDocument()
  })

  it('кованый: один гибкий +1 и +1 к КБ', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[RACE], 'warforged')
    expect(screen.getByText('Кованый: +1 к одной характеристике на выбор.')).toBeInTheDocument()
    // ЛВК 14 + 1 (гибкий по умолчанию) = 15 → +2; кольчужная рубаха 13 + 2 + 1 = 16
    expect(sheetValue('Класс брони')).toBe('16')
    await user.selectOptions(armorSelect(), 'plate')
    expect(sheetValue('Класс брони')).toBe('19')
  })

  it('кованый: гибкий бонус можно перенести на Силу', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[RACE], 'warforged')
    const flex = screen.getByDisplayValue('+1 Ловкость')
    await user.selectOptions(flex, 'str')
    expect(within(abilityRow('СИЛ')).getByText(/^16/)).toBeInTheDocument()
  })

  it('людоящер без доспеха: КБ 13 + Ловкость', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[RACE], 'lizardfolk')
    await user.selectOptions(armorSelect(), 'none')
    // ЛВК 14 → +2
    expect(sheetValue('Класс брони')).toBe('15')
  })

  it('табакси: Внимательность и Скрытность с владением', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[RACE], 'tabaxi')
    expect(skillLine('Внимательность')).toHaveTextContent('●')
    expect(skillLine('Скрытность')).toHaveTextContent('●')
  })

  it('полуэльф: предупреждение при одинаковых гибких бонусах', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[RACE], 'half-elf')
    await user.selectOptions(screen.getByDisplayValue('+1 Ловкость'), 'con')
    expect(screen.getByText('Выбери две разные характеристики для гибких бонусов +1.')).toBeInTheDocument()
  })

  it('скорость в свитке меняется вместе с расой', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[RACE], 'satyr')
    expect(sheetValue('Скорость')).toBe('35 фт.')
    await user.selectOptions(selects()[RACE], 'stout-halfling')
    expect(sheetValue('Скорость')).toBe('25 фт.')
  })
})

describe('характеристики', () => {
  it('стандартный массив: выбор занятого значения меняет значения местами', async () => {
    const { user } = setup()
    const str = within(abilityRow('СИЛ')).getByRole('combobox')
    await user.selectOptions(str, '8')
    expect(str).toHaveValue('8')
    expect(within(abilityRow('ХАР')).getByRole('combobox')).toHaveValue('15')
  })

  it('покупка очков: старт со всех 8 и счётчик 0 / 27', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Покупка очков (27)' }))
    expect(screen.getByText('Потрачено очков: 0 / 27')).toBeInTheDocument()
  })

  it('покупка очков: нельзя опуститься ниже 8 и подняться выше 15', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Покупка очков (27)' }))
    const row = abilityRow('СИЛ')
    await user.click(within(row).getByRole('button', { name: '−' }))
    expect(baseValue(row)).toBe('8')
    for (let i = 0; i < 10; i++) await user.click(within(row).getByRole('button', { name: '+' }))
    expect(baseValue(row)).toBe('15')
    expect(within(row).getByText('(9 очк.)')).toBeInTheDocument()
  })

  it('покупка очков: нельзя потратить больше 27', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Покупка очков (27)' }))
    for (const short of ['СИЛ', 'ЛВК', 'ТЕЛ']) {
      for (let i = 0; i < 7; i++)
        await user.click(within(abilityRow(short)).getByRole('button', { name: '+' }))
    }
    expect(screen.getByText('Потрачено очков: 27 / 27')).toBeInTheDocument()
    await user.click(within(abilityRow('ИНТ')).getByRole('button', { name: '+' }))
    expect(screen.getByText('Потрачено очков: 27 / 27')).toBeInTheDocument()
  })

  it('бросок 4d6: значения от 3 до 18 и кнопка «Бросить все шесть»', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Бросок 4d6' }))
    await user.click(screen.getByRole('button', { name: 'Бросить все шесть значений' }))
    expect(screen.getAllByRole('button', { name: 'Перебросить' })).toHaveLength(6)
  })
})

describe('навыки', () => {
  it('нельзя выбрать больше навыков, чем даёт класс', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[CLASS], 'rogue')
    expect(screen.getByText('Выбор класса (4/4)')).toBeInTheDocument()
    const chosen = screen
      .getAllByRole('button')
      .filter((b) => b.className.includes('py-1.5') && !b.disabled)
    const disabled = screen
      .getAllByRole('button')
      .filter((b) => b.className.includes('py-1.5') && b.disabled)
    expect(chosen).toHaveLength(4)
    expect(disabled.length).toBeGreaterThan(0)
  })

  it('снятие навыка освобождает место', async () => {
    const { user } = setup()
    const active = screen
      .getAllByRole('button')
      .find((b) => b.className.includes('py-1.5') && b.className.includes('border-amber-500'))
    await user.click(active)
    expect(screen.getByText('Выбор класса (1/2)')).toBeInTheDocument()
  })

  it('спасброски класса отмечены и получают бонус мастерства', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[CLASS], 'wizard')
    const intSave = screen.getAllByText('Интеллект').map((el) => el.closest('li')).find(Boolean)
    // ИНТ 12 + 1 (эльф) = 13 → +1, плюс мастерство +2
    expect(intSave).toHaveTextContent('●')
    expect(intSave).toHaveTextContent('+3')
  })
})

describe('копирование листа', () => {
  it('копирует имя, расу и класс в буфер обмена', async () => {
    const { user } = setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    await user.type(screen.getByPlaceholderText('Назови искателя приключений…'), 'Торин')
    await user.selectOptions(selects()[RACE], 'mountain-dwarf')
    await user.click(screen.getByRole('button', { name: 'Копировать лист (текст)' }))
    expect(writeText).toHaveBeenCalledOnce()
    const text = writeText.mock.calls[0][0]
    expect(text).toMatch(/^Торин — 1 уровень, Дварф \(горный\), Воин/)
    expect(text).toContain('КБ 15')
  })

  it('без имени подставляет «Безымянный герой»', async () => {
    const { user } = setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    await user.click(screen.getByRole('button', { name: 'Копировать лист (текст)' }))
    expect(writeText.mock.calls[0][0]).toMatch(/^Безымянный герой/)
  })
})

// Известные дефекты (qa/bug-reports.md). Тесты описывают правильное поведение
// и помечены it.fails: как только баг исправят, тест «упадёт» и напомнит снять отметку.
describe('известные дефекты', () => {
  it.fails('BUG-01: КБ варвара без доспеха = 10 + ЛВК + ТЕЛ', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[CLASS], 'barbarian')
    await user.selectOptions(armorSelect(), 'none')
    // ЛВК 16 (+3), ТЕЛ 13 (+1)
    expect(sheetValue('Класс брони')).toBe('14')
  })

  it.fails('BUG-03: холмовой дварф получает +1 хит', async () => {
    const { user } = setup()
    await user.selectOptions(selects()[RACE], 'hill-dwarf')
    // d10 + ТЕЛ 15 (+2) + 1
    expect(sheetValue('Хиты (1 ур.)')).toBe('13')
  })
})
