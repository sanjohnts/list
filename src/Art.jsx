import envelopePhoto from './assets/envelope.webp'
import getPhoto from './assets/wish-get.webp'
import goPhoto from './assets/wish-go.webp'
import homePhoto from './assets/wish-home.webp'

// All drawings used by the app. They are decorative, so hidden from screen readers.

const STAR = 'M0-10 2.6-3.4 9.5-3.1 4.1 1.3 5.9 8.1 0 4.2-5.9 8.1-4.1 1.3-9.5-3.1-2.6-3.4Z'

export function Envelope({ note }) {
  return (
    <svg className="envelope" viewBox="0 0 630 760" aria-hidden="true">
      <image href={envelopePhoto} width="630" height="760" />
      <g className="envelope-title" textAnchor="middle">
        <text x="315" y="278">My New Year</text>
        <text x="315" y="360">Wishlist</text>
      </g>
      <text className="envelope-note" x="315" y="726" textAnchor="middle">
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

const PHOTOS = { Get: getPhoto, Go: goPhoto, Home: homePhoto }

// Kinds without a photo use a drawing.
const PICTURES = {
  Do: (
    <>
      <path d="M34 54 22 92 38 86 48 98 56 58ZM66 54 78 92 62 86 52 98 44 58Z" fill="#8f1519" />
      <circle cx="50" cy="38" r="32" fill="#c4252a" />
      <circle cx="50" cy="38" r="23" fill="#f5e3d6" />
      <path d={STAR} transform="translate(50 39) scale(1.6)" fill="#c4252a" />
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
  if (PHOTOS[category]) {
    return <img className="picture" src={PHOTOS[category]} alt="" />
  }
  return (
    <svg className="picture" viewBox="0 0 100 100" aria-hidden="true">
      {PICTURES[category] ?? PICTURES.Other}
    </svg>
  )
}
