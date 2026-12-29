import type { PropsWithChildren } from 'react'
import { Ingredient } from './Food'

function Chef({ happy }: { happy: boolean }) {
  return (
    <g transform="translate(97 139)" stroke="#603720" strokeWidth="3.3">
      <path d="M-50 68Q-52 9-3 8Q48 9 51 69" fill="#fff7e6" />
      <path d="M-38 33L0 54 38 33 35 45 3 65-33 46Z" fill="#f5502b" />
      <g className="chef-head">
        <path
          fill="#fffbed"
          d="M-57-6Q-62-34-53-58Q-52-62-27-46Q0-55 29-46Q55-65 56-56Q61-37 56-7C79 64-76 62-57-6Z"
        />
        <path
          d="M-55-9Q-58-35-52-55L-25-42Q-19-21-55-9M53-13Q57-35 53-54L30-40Q30-24 53-13"
          fill="#ffa13c"
          stroke="none"
        />
        <path d="M-49-25L-48-44-37-36ZM39-36L49-44 49-26Z" fill="#ee7859" strokeWidth="2.3" />
        <path d="M-15-39Q-12-19-6-27L-5-39M0-40Q3-16 9-25L12-39" fill="#fa993f" stroke="none" />
        <g transform="translate(-7 -49) rotate(-8)">
          <path
            d="M-31 0V-17C-55-22-40-51-23-44C-19-68 20-64 20-44C49-56 54-21 32-17V1Z"
            fill="#fffef8"
          />
          <path d="M-31-14Q-3-18 32-13L32 2Q1-3-31 2Z" fill="#fdf5dc" />
          <path d="M-19-29L-16-19M13-19L17-30M-4-33V-21" stroke="#e0c5a0" fill="none" />
        </g>
        <g stroke="none" fill="#ffad8d">
          <ellipse cx="-33" cy="14" rx="11" ry="6" />
          <ellipse cx="34" cy="14" rx="11" ry="6" />
        </g>
        {[-1, 1].map((n) => (
          <g key={n} transform={'scale(' + n + ' 1)'}>
            <path d="M46 5l20-5M46 13l17 6" fill="none" strokeWidth="2.7" />
            {happy ? (
              <path d="M15 4Q24-9 31 4" fill="none" strokeWidth="4" />
            ) : (
              <g className="chef-eye" stroke="none">
                <ellipse cx="24" cy="0" rx="5.2" ry="7" fill="#462818" />
                <circle cx="25" cy="-2.5" r="1.8" fill="#fff" />
              </g>
            )}
          </g>
        ))}
        <path d="M-9 13Q0 16 9 13Q8 25 0 24Q-7 23-9 13Z" fill="#f77f65" strokeWidth="2.6" />
        <path d="M-16 10Q-12 20 0 10Q11 20 16 10" fill="#fffbed" />
        <path d="M-3 7H3L0 10Z" fill="#563520" />
      </g>
      <path
        d="M-56 67C-67 67-65 45-48 45C-32 45-27 66-40 67ZM30 67C18 67 23 45 40 45C55 45 60 67 46 67Z"
        fill="#fffaed"
      />
      <path d="M-53 65v-6m9 6v-6M35 65v-6m9 6v-6" strokeWidth="2" fill="none" />
    </g>
  )
}
function Scenery() {
  return (
    <>
      <defs>
        <pattern id="k-tiles" width="60" height="48" patternUnits="userSpaceOnUse">
          <rect width="60" height="48" fill="#fbefd3" />
          <rect x="1" y="1" width="57" height="45" rx="4" fill="#b8dfce" />
          <path d="M4 42V6H52" fill="none" stroke="#d7eed4" strokeWidth="3" />
        </pattern>
        <linearGradient id="k-sun" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#ffecca" />
          <stop offset="1" stopColor="#fffcdb" />
        </linearGradient>
        <linearGradient id="k-wood" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#edaf68" />
          <stop offset="1" stopColor="#ffdc95" />
        </linearGradient>
        <pattern id="k-checks" width="26" height="26" patternUnits="userSpaceOnUse">
          <rect width="26" height="26" fill="#fff4d0" />
          <path d="M6 0V26M0 6H26" stroke="#ee6549" strokeWidth="12" opacity=".52" />
        </pattern>
        <path
          id="k-star"
          d="M0-14Q2-2 11 0Q2 1 0 14Q-2 2-11 0Q-2-2 0-14"
          fill="#fff8ad"
          stroke="#e6901c"
          strokeWidth="2"
        />
      </defs>
      <path fill="url(#k-sun)" d="M0 0h640v210H0Z" />
      <path fill="url(#k-tiles)" d="M0 93h640v117H0Z" />
      <path d="M0 92H640" stroke="#e6b671" strokeWidth="4" />
      <g stroke="#cd8e56" strokeWidth="3">
        <path d="M-4-12H192V108H-4" fill="#ffe6ad" />
        <path d="M-4-14H180V98H-4" fill="#9ae2ec" />
        <path
          fill="#fffbe7"
          stroke="none"
          d="M0 20Q12 7 31 17Q47-4 63 11Q79 8 84 25H0M117 50Q123 38 132 43Q142 22 160 34Q175 34 178 50Z"
        />
        <path fill="#71b568" stroke="none" d="M0 68Q22 42 48 63Q74 54 103 75Q149 55 182 79V98H0" />
        <path d="M101-10V98M0 55H180" strokeWidth="9" stroke="#ffe5ac" />
        <rect x="-10" y="99" width="212" height="14" rx="5" fill="#ffcb82" />
        <path d="M0-8H61Q51 38 20 62Q44 84 35 104H0" fill="#f98249" stroke="#d96a35" />
        <path d="M42 0Q32 31 11 52M11 68Q19 78 19 97" stroke="#ffb262" strokeWidth="6" fill="none" />
        <path d="M0 54l24 4-2 9-22-2" fill="#ffdf7b" />
      </g>
      <path d="M130 0H210L40 192H0ZM250 0H279L121 193H92Z" fill="#fffde0" opacity=".25" />
      <g fill="#cb8743" stroke="#b46f35" strokeWidth="3">
        <rect x="450" y="24" width="220" height="12" rx="6" fill="#edb16a" />
        <g transform="translate(504 33)">
          <path d="M0-11V44" strokeWidth="9" stroke="#914329" />
          <path d="M-17 42Q0 29 17 42L21 87Q0 95-21 87Z" fill="#e99140" />
          <path d="M-9 52V76M0 52V76M9 52V76" strokeWidth="4" stroke="#ad5125" />
        </g>
        <path d="M551 24v50" stroke="#64958a" strokeWidth="8" />
        <ellipse cx="551" cy="91" rx="18" ry="23" fill="#96beba" stroke="#577e79" />
        <path d="M542 90Q541 78 552 77" fill="none" stroke="#d8f7df" strokeWidth="4" />
      </g>
      <g transform="translate(608 132)">
        <g fill="#54a34e" stroke="#478044" strokeWidth="3">
          <path d="M0 19Q-48-1-34-26Q-8-26 0 19M-4 13Q-26-48 12-46Q24-18-4 13M-4 14Q7-21 37-24Q38 12-4 14" />
          <path d="M-4 24L4-29M-5 19L-26-14M-2 15L27-14" stroke="#97cb5e" />
        </g>
        <path d="M-35 15H33L23 61H-25Z" fill="#ed7956" stroke="#a85029" strokeWidth="3" />
        <rect
          x="-39"
          y="11"
          width="77"
          height="12"
          rx="5"
          fill="#ffa061"
          stroke="#a85029"
          strokeWidth="3"
        />
      </g>
      <path d="M0 192H640V320H0Z" fill="url(#k-wood)" />
      <path d="M0 192H640" stroke="#af6637" strokeWidth="5" />
      <path d="M0 199H640M0 246H640M0 300H640" stroke="#ffecaf" strokeWidth="3" />
      <path
        d="M0 242H640M0 296H640M166 193L147 242M566 247L590 296M177 317H23M608 213H640M43 228h114m-92 5h24M500 269h120m-40 6h35"
        stroke="#d28b47"
        opacity=".7"
        strokeWidth="2.2"
      />
      <path
        d="M455 318L586 220 699 270 700 349Z"
        fill="url(#k-checks)"
        stroke="#c5743e"
        strokeWidth="2"
      />
      <g transform="translate(548 180)" stroke="#97532c" strokeWidth="3">
        <path fill="#fff5cd" d="M-17-32H17V-9Q30-5 30 9V44Q5 51-30 44V10Q-30-5-17-9Z" />
        <path d="M-29 11H29V43Q0 50-29 43Z" fill="#ac4b28" />
        <rect fill="#ef5b38" x="-20" y="-40" width="40" height="15" rx="4" />
        <rect fill="#ffcb5a" x="-24" y="9" width="48" height="28" rx="5" stroke="none" />
        <path d="M-17 22Q0 10 9 21L17 16V29L9 24Q0 34-17 22" fill="#c84228" stroke="none" />
        <path d="M-12-18V-8M-20-1L-23 5" stroke="#fff" strokeWidth="5" />
      </g>
      <g strokeWidth="2.6" transform="translate(42 265)">
        <ellipse cy="22" rx="53" ry="10" fill="#c47335" opacity=".5" />
        <g transform="translate(-18 -10) rotate(-35) scale(1.1)">
          <Ingredient kind="greens" />
        </g>
        <g transform="translate(13 0) rotate(20)">
          <Ingredient kind="tomato" whole />
        </g>
        <g transform="translate(48 13) rotate(-20) scale(.75)">
          <Ingredient kind="garlic" whole />
        </g>
      </g>
    </>
  )
}

export default function Kitchen({ happy, children }: PropsWithChildren<{ happy: boolean }>) {
  return (
    <svg
      className="kitchen-art"
      viewBox="0 0 640 320"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Scenery />
      <Chef happy={happy} />
      <g strokeWidth="2.8">{children}</g>
      <g className="twinkle">
        <use href="#k-star" x="203" y="86" />
        <use href="#k-star" x="465" y="151" />
      </g>
      <g className="twinkle later">
        <use href="#k-star" x="225" y="64" />
        <use href="#k-star" x="569" y="261" />
      </g>
    </svg>
  )
}
