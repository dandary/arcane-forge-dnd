/** SVG-силуэты поверх DiceBear: клюв/перья (ааракокра), рога (камбион / тифлинг), клыки (полуорк), морда (драконорождённый). */

function SvgShell({ children }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
    >
      {children}
    </svg>
  )
}

export function RacePortraitOverlay({ raceId }) {
  if (raceId === 'aarakocra') {
    return (
      <SvgShell>
        <g opacity={0.93}>
          <path
            d="M50 3 Q41 17 39 31 Q44 21 50 12 Q56 21 61 31 Q59 17 50 3"
            fill="#57534e"
            stroke="#1c1917"
            strokeWidth="0.4"
          />
          <path
            d="M36 24 Q33 42 35 52"
            stroke="#78716c"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M64 24 Q67 42 65 52"
            stroke="#78716c"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </g>
        <polygon points="40,70 50,90 60,70" fill="#c2410c" stroke="#431407" strokeWidth="0.45" />
        <polygon points="43,71 50,84 57,71" fill="#ea580c" opacity="0.9" />
      </SvgShell>
    )
  }

  if (raceId === 'cambion') {
    return (
      <SvgShell>
        <path
          d="M25 38 Q11 14 17 7 Q21 18 29 30 Z"
          fill="#171717"
          stroke="#fbbf24"
          strokeWidth="0.5"
        />
        <path
          d="M75 38 Q89 14 83 7 Q79 18 71 30 Z"
          fill="#171717"
          stroke="#fbbf24"
          strokeWidth="0.5"
        />
      </SvgShell>
    )
  }

  if (raceId === 'tiefling') {
    return (
      <SvgShell>
        <path
          d="M31 41 Q21 17 26 11 Q29 23 34 34 Z"
          fill="#27272a"
          stroke="#dc2626"
          strokeWidth="0.4"
        />
        <path
          d="M69 41 Q79 17 74 11 Q71 23 66 34 Z"
          fill="#27272a"
          stroke="#dc2626"
          strokeWidth="0.4"
        />
      </SvgShell>
    )
  }

  if (raceId === 'half-orc') {
    return (
      <SvgShell>
        <polygon points="37,74 33,82 39,82" fill="#fef9c3" stroke="#292524" strokeWidth="0.3" />
        <polygon points="63,74 67,82 61,82" fill="#fef9c3" stroke="#292524" strokeWidth="0.3" />
      </SvgShell>
    )
  }

  if (raceId === 'warforged') {
    return (
      <SvgShell>
        <g fill="none" stroke="#1c1917" strokeWidth="0.7" opacity={0.75}>
          <path d="M50 14 L50 34" />
          <path d="M30 40 Q50 34 70 40" />
          <path d="M34 62 Q50 68 66 62" />
        </g>
        <g fill="#d6d3d1" stroke="#292524" strokeWidth="0.3">
          <circle cx="33" cy="42" r="1.3" />
          <circle cx="67" cy="42" r="1.3" />
          <circle cx="37" cy="64" r="1.1" />
          <circle cx="63" cy="64" r="1.1" />
        </g>
      </SvgShell>
    )
  }

  if (raceId === 'tabaxi') {
    return (
      <SvgShell>
        <path d="M26 34 L22 8 L40 24 Z" fill="#b7793d" stroke="#3f2a14" strokeWidth="0.5" />
        <path d="M74 34 L78 8 L60 24 Z" fill="#b7793d" stroke="#3f2a14" strokeWidth="0.5" />
        <path d="M27 29 L25 14 L35 24 Z" fill="#f4c2a1" opacity="0.8" />
        <path d="M73 29 L75 14 L65 24 Z" fill="#f4c2a1" opacity="0.8" />
      </SvgShell>
    )
  }

  if (raceId === 'minotaur') {
    return (
      <SvgShell>
        <path d="M30 30 Q10 26 8 10 Q18 22 34 24 Z" fill="#f5f5dc" stroke="#44403c" strokeWidth="0.5" />
        <path d="M70 30 Q90 26 92 10 Q82 22 66 24 Z" fill="#f5f5dc" stroke="#44403c" strokeWidth="0.5" />
      </SvgShell>
    )
  }

  if (raceId === 'satyr') {
    return (
      <SvgShell>
        <path d="M36 26 Q30 12 36 6 Q36 16 40 24 Z" fill="#a8a29e" stroke="#44403c" strokeWidth="0.4" />
        <path d="M64 26 Q70 12 64 6 Q64 16 60 24 Z" fill="#a8a29e" stroke="#44403c" strokeWidth="0.4" />
      </SvgShell>
    )
  }

  if (raceId === 'aasimar') {
    return (
      <SvgShell>
        <ellipse cx="50" cy="9" rx="17" ry="3.5" fill="none" stroke="#fde68a" strokeWidth="1.2" opacity="0.85" />
      </SvgShell>
    )
  }

  if (raceId === 'dragonborn') {
    return (
      <SvgShell>
        <path
          d="M33 46 Q42 40 50 42 Q58 40 67 46"
          stroke="#78350f"
          strokeWidth="0.85"
          fill="none"
          opacity={0.65}
          strokeLinecap="round"
        />
      </SvgShell>
    )
  }

  return null
}

export function CharacterPortrait({ src, raceId, size, imgClassName = '', className = '' }) {
  const n = Number(size) || 176
  const birdTint = raceId === 'aarakocra'

  return (
    <div
      className={`relative overflow-hidden rounded-lg bg-stone-900 ${className}`}
      style={{ width: n, height: n }}
    >
      <img
        src={src}
        alt=""
        width={n}
        height={n}
        draggable={false}
        className={`h-full w-full object-cover ${birdTint ? 'saturate-[1.12] hue-rotate-[6deg]' : ''} ${imgClassName}`}
      />
      <RacePortraitOverlay raceId={raceId} />
    </div>
  )
}
