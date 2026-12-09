import { useMemo, useState } from 'react'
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
} from './data/gameData'
import {
  abilityMod,
  formatMod,
  pointBuyCost,
  totalPointBuyCost,
  rollSixScores,
  roll4d6DropLowest,
  racialBonuses,
  computeAc,
  flexOptionsFor,
  flexDefaultsFor,
} from './lib/mechanics'
import {
  buildPortraitDataUri,
  identityPortraitSeed,
  randomPortraitSeed,
} from './lib/portrait'
import { CharacterPortrait } from './components/RacePortrait.jsx'

const STANDARD_PRESET = {
  str: 15,
  dex: 14,
  con: 13,
  int: 12,
  wis: 10,
  cha: 8,
}

const PB_START = Object.fromEntries(ABILITIES.map((a) => [a, 8]))

function skillPoolFor(classDef, bgDef, raceDef) {
  const bgSet = new Set([...bgDef.skills, ...(raceDef?.skills ?? [])])
  const primary = classDef.skills.filter((s) => !bgSet.has(s))
  if (primary.length >= classDef.skillCount) return primary
  const allKeys = SKILL_LIST.map((s) => s.key)
  return [...new Set([...primary, ...allKeys])]
}

/** Оставляет допустимые навыки и добирает недостающие до нужного количества. */
function fillClassSkills(pool, count, prevSel) {
  const allowed = new Set(pool)
  const next = prevSel.filter((k) => allowed.has(k)).slice(0, count)
  for (const k of pool) {
    if (next.length >= count) break
    if (!next.includes(k)) next.push(k)
  }
  return next
}

function assignStandardSwap(prev, ability, newVal) {
  const oldVal = prev[ability]
  const twin = ABILITIES.find((a) => a !== ability && prev[a] === newVal)
  const next = { ...prev, [ability]: newVal }
  if (twin) next[twin] = oldVal
  return next
}

function Ornament() {
  return (
    <svg
      className="mx-auto h-3 w-32 text-amber-600/50"
      viewBox="0 0 120 12"
      fill="none"
      aria-hidden
    >
      <path
        d="M0 6h40M80 6h40M52 2c2 2 4 2 8 0s6-2 8 0"
        stroke="currentColor"
        strokeWidth="1"
      />
      <circle cx="60" cy="6" r="2.5" fill="currentColor" />
    </svg>
  )
}

function Panel({ children, className = '' }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-amber-900/35 bg-gradient-to-br from-zinc-900/90 via-zinc-950/95 to-stone-950/90 p-6 shadow-[0_0_0_1px_rgba(251,191,36,0.06),inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-sm ${className}`}
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full bg-violet-600/10 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-20 h-40 w-40 rounded-full bg-amber-700/10 blur-3xl"
        aria-hidden
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}

export default function App() {
  const [name, setName] = useState('')
  const [abilityMethod, setAbilityMethod] = useState('standard')
  const [baseAbilities, setBaseAbilities] = useState(() => ({ ...STANDARD_PRESET }))
  const [raceId, setRaceId] = useState('high-elf')
  const [classId, setClassId] = useState('fighter')
  const [backgroundId, setBackgroundId] = useState('soldier')
  const [armorId, setArmorId] = useState('chain-shirt')
  const [halfElfFlex, setHalfElfFlex] = useState(() => flexDefaultsFor(RACES.find((r) => r.id === 'half-elf')))
  const [classSkills, setClassSkills] = useState([])
  const [portraitSeed, setPortraitSeed] = useState(() =>
    identityPortraitSeed('', 'high-elf', 'fighter', 'soldier'),
  )

  const race = RACES.find((r) => r.id === raceId) ?? RACES[0]
  const cls = CLASSES.find((c) => c.id === classId) ?? CLASSES[0]
  const bg = BACKGROUNDS.find((b) => b.id === backgroundId) ?? BACKGROUNDS[0]
  const armor = ARMOR.find((a) => a.id === armorId) ?? ARMOR[0]

  const racial = useMemo(
    () => racialBonuses(race, race.flexible ? halfElfFlex : []),
    [race, halfElfFlex],
  )

  const finalScores = useMemo(() => {
    const o = {}
    ABILITIES.forEach((a) => {
      o[a] = baseAbilities[a] + (racial[a] || 0)
    })
    return o
  }, [baseAbilities, racial])

  const pbTotal = useMemo(() => totalPointBuyCost(baseAbilities), [baseAbilities])
  const pbValid = pbTotal <= 27

  const pool = useMemo(() => skillPoolFor(cls, bg, race), [cls, bg, race])

  // При смене класса, предыстории или расы набор доступных навыков меняется:
  // пересчитываем выбор прямо во время рендера (без useEffect).
  const skillKey = `${classId}|${backgroundId}|${raceId}`
  const [skillKeySeen, setSkillKeySeen] = useState(null)
  // Результат копирования: null | { ok: true } | { ok: false, text }
  const [copyStatus, setCopyStatus] = useState(null)
  if (skillKeySeen !== skillKey) {
    setSkillKeySeen(skillKey)
    setClassSkills((prev) => fillClassSkills(pool, cls.skillCount, prev))
  }

  const toggleClassSkill = (key) => {
    setClassSkills((prev) => {
      if (prev.includes(key))
        return prev.filter((k) => k !== key)
      if (prev.length >= cls.skillCount) return prev
      return [...prev, key]
    })
  }

  const pb = 2
  const skillProficiency = useMemo(() => {
    const s = new Set([...bg.skills, ...(race.skills ?? []), ...classSkills])
    return s
  }, [bg.skills, race.skills, classSkills])

  const ac = useMemo(
    () => computeAc(armor, finalScores.dex, race),
    [armor, finalScores.dex, race],
  )

  const maxHp = Math.max(1, cls.hitDie + abilityMod(finalScores.con))

  const passivePerception = 10 + abilityMod(finalScores.wis) + (skillProficiency.has('perception') ? pb : 0)

  const portraitUri = useMemo(
    () => buildPortraitDataUri(portraitSeed, raceId),
    [portraitSeed, raceId],
  )

  const changeMethod = (m) => {
    setAbilityMethod(m)
    if (m === 'standard') setBaseAbilities({ ...STANDARD_PRESET })
    else if (m === 'pointbuy') setBaseAbilities({ ...PB_START })
    else setBaseAbilities(rollSixScores())
  }

  const copySheet = async () => {
    const lines = [
      `${name || 'Безымянный герой'} — 1 уровень, ${race.name}, ${cls.name}`,
      `Предыстория: ${bg.name}`,
      '',
      'Характеристики (с расовыми бонусами):',
      ...ABILITIES.map(
        (a) =>
          `  ${ABILITY_LABELS[a]}: ${finalScores[a]} (${formatMod(abilityMod(finalScores[a]))})`,
      ),
      '',
      `Сид портрета (база DiceBear + силуэт расы · ${raceId}): ${portraitSeed}`,
      '',
      `КБ ${ac} | Хиты ${maxHp} | Скорость ${race.speed} фт. | Пассивная внимательность ${passivePerception}`,
      '',
      'Владения:',
      `  Спасброски: ${cls.saves.map((s) => ABILITY_LABELS[s]).join(', ')}`,
      `  Навыки: ${[...skillProficiency].map((k) => SKILL_LIST.find((s) => s.key === k)?.label).join(', ')}`,
      '',
      'Черты расы и заметки:',
      ...race.features.map((f) => `  • ${f}`),
    ]
    const text = lines.join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus({ ok: true })
    } catch {
      // Буфер обмена недоступен (нет разрешения, HTTP, старый браузер) —
      // показываем текст, чтобы его можно было скопировать вручную.
      setCopyStatus({ ok: false, text })
    }
  }

  const halfElfFlexOptions = flexOptionsFor(race)

  return (
    <div className="min-h-screen bg-zinc-950 text-stone-200">
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.12),transparent_50%),radial-gradient(ellipse_at_bottom,_rgba(180,83,9,0.12),transparent_45%)]"
        aria-hidden
      />
      <div className="pointer-events-none fixed inset-0 opacity-[0.03] [background-image:url('data:image/svg+xml,%3Csvg viewBox=%220 0 256 256%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%224%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E')]"
        aria-hidden
      />

      <header className="relative border-b border-amber-900/30 bg-black/40 px-4 py-10 text-center backdrop-blur-md">
        <p className="mb-2 font-display text-xs font-semibold uppercase tracking-[0.35em] text-amber-500/90">
          Пятое издание · Кодекс героя
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-transparent [text-shadow:0_0_40px_rgba(251,191,36,0.15)] bg-gradient-to-r from-amber-200 via-amber-400 to-orange-700 bg-clip-text sm:text-5xl">
          Арканная кузня
        </h1>
        <Ornament />
        <p className="mx-auto mt-3 max-w-xl font-body text-lg italic text-stone-400">
          Создай героя, достойного саги и песен — бросок костей, клятвы и чернила на свитке судьбы.
        </p>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl space-y-8 px-4 py-10 pb-24">
        <Panel>
          <h2 className="font-display text-xl font-semibold text-amber-100/95">
            Личность
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            Имя — первое заклинание против забвения.
          </p>
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-start">
            <div className="flex shrink-0 flex-col items-center gap-3 md:w-[200px]">
              <div
                className="relative rounded-xl border-2 border-amber-800/45 bg-gradient-to-br from-stone-950 to-black p-2 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] ring-1 ring-amber-600/25"
                role="img"
                aria-label="Предпросмотр портрета"
              >
                <CharacterPortrait
                  src={portraitUri}
                  raceId={raceId}
                  size={176}
                />
              </div>
              <div className="flex w-full flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPortraitSeed(
                      identityPortraitSeed(name, raceId, classId, backgroundId),
                    )
                  }
                  className="rounded-lg border border-amber-700/50 bg-amber-950/35 px-3 py-2 font-display text-[11px] font-semibold uppercase tracking-wider text-amber-100 hover:bg-amber-950/55"
                >
                  Как у героя
                </button>
                <button
                  type="button"
                  onClick={() => setPortraitSeed(randomPortraitSeed())}
                  className="rounded-lg border border-violet-800/50 bg-violet-950/35 px-3 py-2 font-display text-[11px] font-semibold uppercase tracking-wider text-violet-100 hover:bg-violet-950/55"
                >
                  Случайный облик
                </button>
              </div>
              <p className="text-center text-[10px] leading-snug text-stone-600">
                Стиль DiceBear «Adventurer» (
                <a
                  href="https://www.dicebear.com/styles/adventurer/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-700/90 underline hover:text-amber-600"
                >
                  CC BY 4.0
                </a>
                ) и силуэты рас (клюв, рога, клыки…); всё локально в браузере.
              </p>
            </div>
            <div className="min-w-0 flex-1">
              <label htmlFor="hero-name" className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Имя героя
              </label>
              <input
                id="hero-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Назови искателя приключений…"
                className="mt-2 w-full max-w-lg rounded-lg border border-amber-900/40 bg-black/50 px-4 py-3 font-body text-lg text-stone-100 outline-none ring-amber-600/30 placeholder:text-stone-600 focus:ring-2"
              />
            </div>
          </div>
        </Panel>

        <div className="grid gap-8 lg:grid-cols-2">
          <Panel>
            <h2 className="font-display text-xl font-semibold text-amber-100/95">
              Происхождение и кровь
            </h2>
            <label htmlFor="race" className="mt-4 block text-xs font-semibold uppercase tracking-wider text-stone-500">
              Раса
            </label>
            <select
              id="race"
              value={raceId}
              onChange={(e) => {
                const nextRace = RACES.find((r) => r.id === e.target.value)
                setRaceId(e.target.value)
                if (nextRace?.flexible) setHalfElfFlex(flexDefaultsFor(nextRace))
              }}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950/80 px-3 py-2.5 font-body text-stone-200 outline-none focus:border-amber-600/50"
            >
              {RACES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <p className="mt-2 text-sm italic text-violet-300/70">{race.tagline}</p>
            {race.description && (
              <p className="mt-3 text-sm leading-relaxed text-stone-300/90">
                {race.description}
              </p>
            )}
            <p className="mt-3 text-xs text-stone-500">
              Скорость {race.speed} фт. ·{' '}
              {Object.entries(race.bonuses)
                .map(([k, v]) => `${ABILITY_LABELS[k]} +${v}`)
                .join(', ')}
              {race.flexible ? ` · +1 на выбор ×${race.flexible}` : ''}
            </p>
            <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-stone-400">
              {race.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>

            {race.flexible > 0 && (
              <div className="mt-4 rounded-lg border border-violet-800/40 bg-violet-950/30 p-4">
                {race.flexible === 2 ? (
                  <p className="text-sm text-stone-300">
                    {race.name}: +1 к двум{' '}
                    <span className="text-violet-200">разным</span> характеристикам
                    (нельзя дважды выбрать одну и ту же строку бонуса).
                  </p>
                ) : (
                  <p className="text-sm text-stone-300">
                    {race.name}: +1 к одной характеристике на выбор.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-3">
                  {Array.from({ length: race.flexible }, (_, i) => i).map((i) => (
                    <select
                      key={i}
                      aria-label={`Расовый бонус +1, выбор ${i + 1}`}
                      value={halfElfFlex[i] ?? ''}
                      onChange={(e) => {
                        const v = e.target.value
                        setHalfElfFlex((prev) => {
                          const next = [...prev]
                          next[i] = v
                          return next
                        })
                      }}
                      className="rounded border border-stone-600 bg-black/40 px-2 py-2 text-sm"
                    >
                      {halfElfFlexOptions.map((a) => (
                        <option key={a} value={a}>
                          +1 {ABILITY_LABELS[a]}
                        </option>
                      ))}
                    </select>
                  ))}
                </div>
                {race.flexible === 2 && halfElfFlex[0] && halfElfFlex[1] && halfElfFlex[0] === halfElfFlex[1] && (
                  <p className="mt-2 text-sm text-red-400">
                    Выбери две разные характеристики для гибких бонусов +1.
                  </p>
                )}
              </div>
            )}

            <label htmlFor="class" className="mt-6 block text-xs font-semibold uppercase tracking-wider text-stone-500">
              Класс
            </label>
            <select
              id="class"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950/80 px-3 py-2.5 font-body text-stone-200 outline-none focus:border-amber-600/50"
            >
              {CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <p className="mt-2 text-sm text-amber-200/60">{cls.epithet}</p>

            <label htmlFor="background" className="mt-6 block text-xs font-semibold uppercase tracking-wider text-stone-500">
              Предыстория
            </label>
            <select
              id="background"
              value={backgroundId}
              onChange={(e) => setBackgroundId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950/80 px-3 py-2.5 font-body text-stone-200 outline-none focus:border-amber-600/50"
            >
              {BACKGROUNDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <p className="mt-2 text-sm italic text-stone-500">{bg.flavor}</p>
            <p className="mt-1 text-xs text-stone-600">
              Черта: <span className="text-stone-400">{bg.trait}</span>
            </p>
          </Panel>

          <Panel>
            <h2 className="font-display text-xl font-semibold text-amber-100/95">
              Характеристики
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { id: 'standard', label: 'Стандартный массив' },
                { id: 'pointbuy', label: 'Покупка очков (27)' },
                { id: 'roll', label: 'Бросок 4d6' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => changeMethod(tab.id)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                    abilityMethod === tab.id
                      ? 'border-amber-500/80 bg-amber-950/50 text-amber-200'
                      : 'border-stone-700 bg-black/30 text-stone-400 hover:border-stone-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {abilityMethod === 'pointbuy' && (
              <p
                className={`mt-3 text-sm ${pbValid ? 'text-emerald-400/90' : 'text-red-400'}`}
              >
                Потрачено очков: {pbTotal} / 27
              </p>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {ABILITIES.map((a) => (
                <div
                  key={a}
                  className="flex items-center justify-between gap-3 rounded-lg border border-stone-800 bg-black/35 px-3 py-2"
                >
                  <span className="text-sm font-medium text-stone-300">
                    {ABILITY_SHORT[a]}
                  </span>
                  {abilityMethod === 'standard' && (
                    <select
                      aria-label={`Значение: ${ABILITY_LABELS[a]}`}
                      value={baseAbilities[a]}
                      onChange={(e) =>
                        setBaseAbilities((prev) =>
                          assignStandardSwap(prev, a, Number(e.target.value)),
                        )
                      }
                      className="rounded border border-stone-600 bg-stone-900 px-2 py-1 text-sm"
                    >
                      {STANDARD_ARRAY.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  )}
                  {abilityMethod === 'pointbuy' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="rounded bg-stone-800 px-2 py-1 text-xs hover:bg-stone-700"
                        onClick={() =>
                          setBaseAbilities((prev) => {
                            const next = Math.max(8, prev[a] - 1)
                            const trial = { ...prev, [a]: next }
                            if (totalPointBuyCost(trial) > 27) return prev
                            return trial
                          })
                        }
                      >
                        −
                      </button>
                      <span className="w-8 text-center font-mono text-base">{baseAbilities[a]}</span>
                      <button
                        type="button"
                        className="rounded bg-stone-800 px-2 py-1 text-xs hover:bg-stone-700"
                        onClick={() =>
                          setBaseAbilities((prev) => {
                            const next = Math.min(15, prev[a] + 1)
                            const trial = { ...prev, [a]: next }
                            if (totalPointBuyCost(trial) > 27) return prev
                            return trial
                          })
                        }
                      >
                        +
                      </button>
                      <span className="text-xs text-stone-500">
                        ({pointBuyCost(baseAbilities[a])} очк.)
                      </span>
                    </div>
                  )}
                  {abilityMethod === 'roll' && (
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg">{baseAbilities[a]}</span>
                      <button
                        type="button"
                        className="text-xs text-amber-500 underline hover:text-amber-400"
                        onClick={() =>
                          setBaseAbilities((prev) => ({
                            ...prev,
                            [a]: roll4d6DropLowest(),
                          }))
                        }
                      >
                        Перебросить
                      </button>
                    </div>
                  )}
                  <div className="text-right text-xs text-stone-500">
                    <div className="font-mono text-stone-200">
                      {finalScores[a]}
                      <span className="text-stone-500">
                        {' '}
                        ({formatMod(abilityMod(finalScores[a]))})
                      </span>
                    </div>
                    {racial[a] ? (
                      <div className="text-emerald-500/90">+{racial[a]} рас.</div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {abilityMethod === 'roll' && (
              <button
                type="button"
                className="mt-4 rounded-lg border border-amber-800/50 bg-amber-950/40 px-4 py-2 text-sm text-amber-200 hover:bg-amber-950/70"
                onClick={() => setBaseAbilities(rollSixScores())}
              >
                Бросить все шесть значений
              </button>
            )}
          </Panel>
        </div>

        <Panel>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex-1">
              <h2 className="font-display text-xl font-semibold text-amber-100/95">
                Владение навыками
              </h2>
              <p className="mt-1 text-sm text-stone-500">
                Предыстория даёт{' '}
                <span className="text-stone-300">{bg.skills.length}</span>{' '}
                фиксированных навыка
                {race.skills?.length ? (
                  <>
                    , раса — ещё{' '}
                    <span className="text-stone-300">{race.skills.length}</span>
                  </>
                ) : null}
                . Выбери{' '}
                <span className="text-amber-200">{cls.skillCount}</span> из списка
                класса (пересечения с предысторией исключены из выбора).
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[...bg.skills, ...(race.skills ?? []).filter((k) => !bg.skills.includes(k))].map((k) => {
                  const sk = SKILL_LIST.find((s) => s.key === k)
                  return (
                    <span
                      key={k}
                      className="rounded-full border border-violet-700/50 bg-violet-950/40 px-3 py-1 text-xs text-violet-200"
                    >
                      {sk?.label}
                    </span>
                  )
                })}
              </div>
              <p className="mt-4 text-xs uppercase tracking-wider text-stone-600">
                Выбор класса ({classSkills.length}/{cls.skillCount})
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {pool.map((k) => {
                  const active = classSkills.includes(k)
                  const disabled =
                    !active && classSkills.length >= cls.skillCount
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleClassSkill(k)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition ${
                        active
                          ? 'border-amber-500/70 bg-amber-950/50 text-amber-100'
                          : disabled
                            ? 'cursor-not-allowed border-stone-800 text-stone-600'
                            : 'border-stone-700 bg-black/40 text-stone-400 hover:border-stone-500'
                      }`}
                    >
                      {SKILL_LIST.find((s) => s.key === k)?.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="lg:w-72">
              <label htmlFor="armor" className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                Доспех (для КБ)
              </label>
              <select
                id="armor"
                value={armorId}
                onChange={(e) => setArmorId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-700 bg-stone-950/80 px-3 py-2.5 text-sm outline-none focus:border-amber-600/50"
              >
                {ARMOR.map((ar) => (
                  <option key={ar.id} value={ar.id}>
                    {ar.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Panel>

        <Panel className="border-amber-700/40">
          <div className="flex flex-col gap-6 lg:flex-row lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
              <div className="mx-auto shrink-0 rounded-xl border border-amber-900/40 bg-black/40 p-1.5 shadow-inner shadow-black/50 sm:mx-0">
                <CharacterPortrait
                  src={portraitUri}
                  raceId={raceId}
                  size={112}
                />
              </div>
              <div>
              <h2 className="font-display text-2xl font-bold text-amber-50">
                Свиток персонажа
              </h2>
              <Ornament />
              <dl className="mt-4 grid gap-x-10 gap-y-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-stone-500">Класс брони</dt>
                  <dd className="font-display text-2xl text-amber-200">{ac}</dd>
                </div>
                <div>
                  <dt className="text-stone-500">Хиты (1 ур.)</dt>
                  <dd className="font-display text-2xl text-amber-200">{maxHp}</dd>
                </div>
                <div>
                  <dt className="text-stone-500">Бонус мастерства</dt>
                  <dd className="text-lg text-stone-200">+{pb}</dd>
                </div>
                <div>
                  <dt className="text-stone-500">Скорость</dt>
                  <dd className="text-lg text-stone-200">{race.speed} фт.</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-stone-500">Пассивная внимательность</dt>
                  <dd className="text-lg text-stone-200">{passivePerception}</dd>
                </div>
              </dl>
              </div>
            </div>

            <div className="flex-1 rounded-lg border border-stone-800 bg-black/40 p-4">
              <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-stone-500">
                Спасброски
              </h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {ABILITIES.map((a) => {
                  const proficient = cls.saves.includes(a)
                  const total =
                    abilityMod(finalScores[a]) + (proficient ? pb : 0)
                  return (
                    <li
                      key={a}
                      className="flex justify-between rounded border border-stone-800/80 px-2 py-1.5 text-sm"
                    >
                      <span className="text-stone-400">
                        {ABILITY_LABELS[a]}
                        {proficient ? (
                          <span className="ml-1 text-amber-600">●</span>
                        ) : null}
                      </span>
                      <span className="font-mono">{formatMod(total)}</span>
                    </li>
                  )
                })}
              </ul>
              <h3 className="mt-6 font-display text-sm font-semibold uppercase tracking-widest text-stone-500">
                Навыки
              </h3>
              <ul
                tabIndex={0}
                aria-label="Навыки"
                className="mt-3 max-h-56 space-y-1 overflow-auto rounded pr-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60"
              >
                {SKILL_LIST.map((sk) => {
                  const prof = skillProficiency.has(sk.key)
                  const bonus =
                    abilityMod(finalScores[sk.ability]) + (prof ? pb : 0)
                  return (
                    <li
                      key={sk.key}
                      className="flex justify-between border-b border-stone-900/80 py-1"
                    >
                      <span className={prof ? 'text-amber-100/90' : 'text-stone-500'}>
                        {sk.label}
                        {prof ? <span className="text-amber-600"> ●</span> : null}
                      </span>
                      <span className="font-mono text-stone-300">{formatMod(bonus)}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-stone-800 pt-6">
            <button
              type="button"
              onClick={copySheet}
              className="rounded-lg bg-gradient-to-r from-amber-700 to-orange-900 px-6 py-3 font-display text-sm font-semibold uppercase tracking-wider text-white shadow-lg shadow-orange-950/40 hover:from-amber-600 hover:to-orange-800"
            >
              Копировать лист (текст)
            </button>
            <span className="self-center text-xs text-stone-400">
              Текст попадёт в буфер обмена — для Discord, ВТТ или запасной свиток.
            </span>
            <p role="status" className="w-full text-sm">
              {copyStatus?.ok && <span className="text-emerald-400">Лист скопирован в буфер обмена.</span>}
              {copyStatus && !copyStatus.ok && (
                <span className="text-red-400">
                  Не удалось скопировать автоматически — выделите текст ниже и скопируйте вручную.
                </span>
              )}
            </p>
            {copyStatus && !copyStatus.ok && (
              <textarea
                readOnly
                aria-label="Текст листа персонажа"
                value={copyStatus.text}
                onFocus={(e) => e.target.select()}
                rows={12}
                className="w-full rounded-lg border border-stone-700 bg-black/50 p-3 font-mono text-xs text-stone-200"
              />
            )}
          </div>
        </Panel>
      </main>

      <footer className="relative border-t border-stone-900 py-8 text-center text-xs text-stone-400">
        Любительский помощник для игры · не связан с Wizards of the Coast. Для героических
        историй за вашим столом.
      </footer>
    </div>
  )
}
