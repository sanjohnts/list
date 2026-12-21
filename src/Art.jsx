// All drawings used by the app. They are decorative, so hidden from screen readers.

const STAR = 'M0-10 2.6-3.4 9.5-3.1 4.1 1.3 5.9 8.1 0 4.2-5.9 8.1-4.1 1.3-9.5-3.1-2.6-3.4Z'

// x and y are percentages of the screen; hollow stars are outlines.
const STARS = [
  [6, 48, 13], [4, 72, 19], [10, 63, 7], [17, 80, 9, true], [21, 30, 8],
  [14, 14, 11, true], [80, 22, 9], [88, 55, 20], [93, 38, 10, true],
  [84, 74, 13, true], [95, 82, 8], [76, 90, 10], [30, 93, 7],
]

function Branch({ className }) {
  const needles = Array.from({ length: 46 }, (_, i) => {
    const x = 12 + i * 8
    const y = 100 + Math.sin(i / 14) * 26
    const length = 52 - i * 0.6 + (i % 3) * 5
    return `M${x} ${y}l${length * 0.75} ${-length * 0.62}M${x} ${y}l${length * 0.8} ${length * 0.55}`
  }).join('')
  return (
    <svg className={`branch ${className}`} viewBox="0 0 430 200">
      <path d={needles} stroke="#2f5a45" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M0 98Q130 134 230 122T390 92"
        fill="none"
        stroke="#4d3a2b"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="lights" />
      <Branch className="branch-a" />
      <Branch className="branch-b" />
      <Branch className="branch-c" />
      {STARS.map(([x, y, size, hollow]) => (
        <svg
          key={`${x}-${y}`}
          className="star"
          viewBox="-12 -12 24 24"
          style={{ left: `${x}%`, top: `${y}%`, width: size * 2 }}
        >
          <path
            d={STAR}
            transform={`rotate(${x * 7})`}
            fill={hollow ? 'none' : '#d9a93a'}
            stroke="#d9a93a"
            strokeWidth={hollow ? 2.6 : 0}
          />
        </svg>
      ))}
    </div>
  )
}

export function Envelope({ note }) {
  return (
    <svg className="envelope" viewBox="0 0 560 630" aria-hidden="true">
      <defs>
        <linearGradient id="pocket" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b42a2d" />
          <stop offset="1" stopColor="#9c1f24" />
        </linearGradient>
        <linearGradient id="satin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9544c" />
          <stop offset="0.5" stopColor="#c23c38" />
          <stop offset="1" stopColor="#a92c2c" />
        </linearGradient>
        <filter id="fold" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dy="-3" stdDeviation="5" floodOpacity="0.35" />
        </filter>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dy="4" stdDeviation="3" floodOpacity="0.3" />
        </filter>
      </defs>

      <path d="M20 250 36 205H524L540 250V400H20Z" fill="#7d161b" />
      <g className="letter">
        <rect x="36" y="24" width="488" height="420" rx="22" fill="#f3f0ea" />
        <g fill="#a80d10" textAnchor="middle" className="envelope-title">
          <text x="280" y="150">My New Year</text>
          <text x="280" y="232">Wishlist</text>
        </g>
        <path
          d="M108 66V26a9 9 0 0 1 18 0V74a13 13 0 0 1-26 0V20"
          transform="translate(4 -4)"
          fill="none"
          stroke="#b08d3e"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d={STAR} transform="translate(352 56) scale(1.3)" fill="#d9a93a" />
        <path d={STAR} transform="translate(150 274) rotate(14)" fill="#d9a93a" />
        <path
          d={STAR}
          transform="translate(446 268) rotate(-12) scale(1.5)"
          fill="none"
          stroke="#d9a93a"
          strokeWidth="2.6"
        />
      </g>

      <path
        d="M20 250 252 358Q280 370 308 358L540 250V620H20Z"
        fill="url(#pocket)"
        filter="url(#fold)"
      />
      <g filter="url(#soft)">
        <path d="M20 342H540V370H20Z" fill="url(#satin)" />
        <path d="M274 356 180 440 172 464 196 456 292 366Z" fill="#b93533" />
        <path d="M286 356 368 432 372 458 350 452 268 366Z" fill="#c23c38" />
        <path
          d="M276 356C236 366 196 346 200 318 204 292 262 312 276 356ZM258 344C250 326 222 312 216 322 212 334 236 346 258 344Z"
          fill="url(#satin)"
          fillRule="evenodd"
        />
        <path
          d="M284 356C324 366 366 340 362 312 356 286 298 310 284 356ZM302 342C310 324 340 304 346 316 350 330 324 344 302 342Z"
          fill="url(#satin)"
          fillRule="evenodd"
        />
        <rect x="265" y="342" width="30" height="27" rx="8" fill="#d14a44" />
      </g>
      <text x="280" y="534" textAnchor="middle" className="envelope-note">
        {note}
      </text>
    </svg>
  )
}

export function BinderClip() {
  return (
    <svg className="clip" viewBox="0 0 140 160" aria-hidden="true">
      <defs>
        <linearGradient id="clip-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b3b3d" />
          <stop offset="0.3" stopColor="#1a1a1b" />
          <stop offset="1" stopColor="#0c0c0d" />
        </linearGradient>
      </defs>
      <path
        d="M54 84 70 34C76 16 46 18 42 0M86 84 70 34C64 16 94 18 98 0"
        fill="none"
        stroke="#777a80"
        strokeWidth="5"
      />
      <path d="M6 78H134L138 152Q138 158 132 158H8Q2 158 2 152Z" fill="url(#clip-body)" />
      <path d="M2 146H138" stroke="#4a4a4d" strokeWidth="3" />
      <path
        d="M40 152C52 128 62 92 56 66 50 44 38 48 40 40 44 26 96 26 100 40 102 48 90 44 84 66 78 92 88 128 100 152"
        fill="none"
        stroke="#c9ccd1"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  )
}

const PICTURES = {
  Do: (
    <>
      <path d="M34 54 22 92 38 86 48 98 56 58ZM66 54 78 92 62 86 52 98 44 58Z" fill="#8f1519" />
      <circle cx="50" cy="38" r="32" fill="#c4252a" />
      <circle cx="50" cy="38" r="23" fill="#f5e3d6" />
      <path d={STAR} transform="translate(50 39) scale(1.6)" fill="#c4252a" />
    </>
  ),
  Get: (
    <>
      <path d="M50 28C30 30 18 20 26 10 34 2 48 12 50 28ZM50 28C70 30 82 20 74 10 66 2 52 12 50 28Z" fill="none" stroke="#8f1519" strokeWidth="6" />
      <rect x="14" y="44" width="72" height="50" rx="3" fill="#c4252a" />
      <path d="M60 44H86V91A3 3 0 0 1 83 94H60Z" fill="#a91b20" />
      <rect x="8" y="28" width="84" height="19" rx="3" fill="#d7383a" />
      <path d="M43 28H57V94H43Z" fill="#f0d9cb" />
    </>
  ),
  Go: (
    <>
      <path d="M36 30V14A6 6 0 0 1 42 8H58A6 6 0 0 1 64 14V30" fill="none" stroke="#6d6f75" strokeWidth="5" />
      <rect x="18" y="26" width="64" height="64" rx="9" fill="#c4252a" />
      <path d="M66 26H73A9 9 0 0 1 82 35V81A9 9 0 0 1 73 90H66Z" fill="#a91b20" />
      <path d="M34 34V82M50 34V82M66 34V82" stroke="#8f1519" strokeWidth="3" strokeLinecap="round" />
      <circle cx="30" cy="93" r="5" fill="#333" />
      <circle cx="70" cy="93" r="5" fill="#333" />
    </>
  ),
  Learn: (
    <g transform="rotate(-10 50 50)">
      <path d="M26 12H80V92H26Z" fill="#e9e2d8" />
      <rect x="20" y="8" width="58" height="82" rx="4" fill="#c4252a" />
      <path d="M20 12A4 4 0 0 1 24 8H30V90H24A4 4 0 0 1 20 86Z" fill="#8f1519" />
      <path d="M68 8V90" stroke="#7d1014" strokeWidth="4" />
    </g>
  ),
  Other: (
    <>
      <path d={STAR} transform="translate(50 52) scale(4.6)" fill="#c4252a" />
      <path d="M50 6 62 36 50 52ZM94 38 69 58 50 52ZM77 89 50 71 50 52ZM23 89 31 58 50 52ZM6 38 38 36 50 52Z" fill="#a91b20" />
    </>
  ),
}

export function Picture({ category }) {
  return (
    <svg className="picture" viewBox="0 0 100 100" aria-hidden="true">
      {PICTURES[category] ?? PICTURES.Other}
    </svg>
  )
}
