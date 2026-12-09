import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

// Регрессионные тесты по итогам аудита доступности
// (https://github.com/dandary/frontend-project, bugs/bug-reports.md).

function setup() {
  const user = userEvent.setup()
  render(<App />)
  return { user }
}

const copyButton = () => screen.getByRole('button', { name: 'Копировать лист (текст)' })

describe('AUDIT BUG-01: поля связаны с подписями', () => {
  it.each(['Имя героя', 'Раса', 'Класс', 'Предыстория', 'Доспех (для КБ)'])(
    'поле «%s» находится по своей подписи',
    (label) => {
      setup()
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    },
  )

  it('у всех выпадающих списков есть доступное имя', () => {
    setup()
    screen.getAllByRole('combobox').forEach((select) => {
      expect(select).toHaveAccessibleName()
    })
  })

  it('списки значений характеристик названы по характеристике', () => {
    setup()
    expect(screen.getByRole('combobox', { name: 'Значение: Сила' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Значение: Харизма' })).toBeInTheDocument()
  })

  it('гибкие расовые бонусы получают имена «выбор 1» и «выбор 2»', async () => {
    const { user } = setup()
    await user.selectOptions(screen.getByLabelText('Раса'), 'half-elf')
    expect(screen.getByRole('combobox', { name: 'Расовый бонус +1, выбор 1' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Расовый бонус +1, выбор 2' })).toBeInTheDocument()
  })
})

describe('AUDIT BUG-02: результат копирования виден пользователю', () => {
  it('до нажатия сообщения нет', () => {
    setup()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('при успехе сообщает, что лист скопирован', async () => {
    const { user } = setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    await user.click(copyButton())
    expect(screen.getByRole('status')).toHaveTextContent('Лист скопирован в буфер обмена.')
    expect(screen.queryByRole('textbox', { name: 'Текст листа персонажа' })).not.toBeInTheDocument()
  })

  it('при ошибке сообщает об этом и показывает текст для ручного копирования', async () => {
    const { user } = setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new DOMException('denied', 'NotAllowedError'))
    await user.type(screen.getByLabelText('Имя героя'), 'Торин')
    await user.click(copyButton())

    expect(screen.getByRole('status')).toHaveTextContent('Не удалось скопировать автоматически')
    const fallback = screen.getByRole('textbox', { name: 'Текст листа персонажа' })
    expect(fallback).toHaveAttribute('readonly')
    expect(fallback.value).toMatch(/^Торин — 1 уровень/)
  })

  it('повторная успешная попытка убирает сообщение об ошибке', async () => {
    const { user } = setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText')
    writeText.mockRejectedValueOnce(new Error('denied')).mockResolvedValueOnce()
    await user.click(copyButton())
    await user.click(copyButton())
    expect(screen.getByRole('status')).toHaveTextContent('Лист скопирован')
    expect(screen.queryByRole('textbox', { name: 'Текст листа персонажа' })).not.toBeInTheDocument()
  })
})

describe('AUDIT BUG-03: список навыков доступен с клавиатуры', () => {
  it('получает фокус клавишей Tab и имеет имя', async () => {
    const { user } = setup()
    const list = screen.getByRole('list', { name: 'Навыки' })
    expect(list).toHaveAttribute('tabindex', '0')

    copyButton().focus()
    await user.tab({ shift: true })
    expect(list).toHaveFocus()
    expect(within(list).getAllByRole('listitem')).toHaveLength(18)
  })
})

describe('AUDIT BUG-04 и BUG-05', () => {
  it('текст подвала использует контрастный цвет', () => {
    setup()
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveClass('text-stone-400')
    expect(footer).not.toHaveClass('text-stone-600')
  })

  it('портрет озвучивается как изображение', () => {
    setup()
    expect(screen.getByRole('img', { name: 'Предпросмотр портрета' })).toBeInTheDocument()
  })
})
