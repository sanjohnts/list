import envelopePhoto from './assets/envelope.webp'
import doPhoto from './assets/wish-do.webp'
import getPhoto from './assets/wish-get.webp'
import goPhoto from './assets/wish-go.webp'
import homePhoto from './assets/wish-home.webp'
import learnPhoto from './assets/wish-learn.webp'
import otherPhoto from './assets/wish-other.webp'

// All drawings used by the app. They are decorative, so hidden from screen readers.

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

const PHOTOS = {
  Do: doPhoto,
  Get: getPhoto,
  Go: goPhoto,
  Home: homePhoto,
  Learn: learnPhoto,
  Other: otherPhoto,
}

export function Picture({ category }) {
  return (
    <img className="picture" src={PHOTOS[category] ?? PHOTOS.Other} alt="" />
  )
}
