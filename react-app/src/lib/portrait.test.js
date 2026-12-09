import { describe, expect, it } from 'vitest'
import { buildPortraitDataUri, identityPortraitSeed, randomPortraitSeed } from './portrait'
import { RACES } from '../data/gameData'

describe('identityPortraitSeed — стабильный сид портрета', () => {
  it('одинаковые данные дают одинаковый сид', () => {
    const a = identityPortraitSeed('Арагорн', 'human', 'ranger', 'outlander')
    const b = identityPortraitSeed('Арагорн', 'human', 'ranger', 'outlander')
    expect(a).toBe(b)
    expect(a).toMatch(/^codex-[0-9a-f]+$/)
  })

  it('регистр и пробелы в имени не влияют', () => {
    expect(identityPortraitSeed('  арагорн ', 'human', 'ranger', 'outlander')).toBe(
      identityPortraitSeed('Арагорн', 'human', 'ranger', 'outlander'),
    )
  })

  it('другая раса — другой сид', () => {
    expect(identityPortraitSeed('A', 'human', 'ranger', 'sage')).not.toBe(
      identityPortraitSeed('A', 'drow', 'ranger', 'sage'),
    )
  })

  it('пустое имя допустимо', () => {
    expect(identityPortraitSeed('', 'human', 'bard', 'noble')).toMatch(/^codex-/)
  })
})

describe('randomPortraitSeed', () => {
  it('каждый раз новый', () => {
    const seeds = new Set(Array.from({ length: 50 }, randomPortraitSeed))
    expect(seeds.size).toBe(50)
  })
})

describe('buildPortraitDataUri', () => {
  it.each(RACES.map((r) => r.id))('портрет для расы %s строится', (id) => {
    const uri = buildPortraitDataUri('test-seed', id)
    expect(uri).toMatch(/^data:image\/svg\+xml/)
  })

  it('без сида и расы не падает', () => {
    expect(buildPortraitDataUri()).toMatch(/^data:image\/svg\+xml/)
  })
})
