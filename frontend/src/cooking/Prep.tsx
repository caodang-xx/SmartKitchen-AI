import { Ingredient } from './Food'
import type { Shot } from './storyboard'

function Board() {
  return (
    <g stroke="#924c24" strokeWidth="3.8">
      <ellipse cx="333" cy="270" rx="192" ry="18" fill="#ae5829" opacity=".34" stroke="none" />
      <path d="M149 242V258Q149 276 175 276H492Q515 276 515 258V242Z" fill="#bf6935" />
      <path
        d="M185 168Q190 155 207 155H461Q479 155 484 170L514 237Q521 258 494 258H172Q141 258 151 235Z"
        fill="#f4a554"
      />
      <path d="M202 171H463L495 241H168Z" fill="#ffc077" stroke="#da8342" strokeWidth="3" />
      <path d="M172 252H476M176 265H294M353 265H449" stroke="#ffcc82" strokeWidth="3" />
      <path
        d="M220 181h193m-180 26h164m-130 16h160m-80 7h22m-145-2h22m158-42h25"
        stroke="#eca15a"
        strokeWidth="3"
      />
      <ellipse
        transform="rotate(-52 195 219)"
        cx="195"
        cy="219"
        rx="15"
        ry="6"
        fill="#9b532b"
        stroke="#cd763b"
      />
    </g>
  )
}
function Knife() {
  return (
    <g className="cut-knife" strokeWidth="4">
      <path d="M354 112L491 39Q505 30 513 44Q520 57 507 66L366 135Z" stroke="#462f24" fill="#247165" />
      <path d="M393 103L499 49" stroke="#68aa8d" strokeWidth="4" />
      <path d="M412 100h1m72-37h1" strokeWidth="7" stroke="#fbecc8" />
      <path d="M358 111L382 97 399 127 371 139" fill="#ffb338" stroke="#61381d" />
      <path d="M195 159Q215 143 355 105L384 157Q275 210 195 159Z" fill="#e9fcfd" stroke="#354550" />
      <path d="M203 158Q289 183 370 140L378 155Q278 202 203 158" fill="#8ab1bf" />
      <path d="M266 144L288 138M303 133L331 124" stroke="white" strokeWidth="7" />
    </g>
  )
}
export function BoardAction({ shot }: { shot: Shot }) {
  const {
    motion,
    food: [food],
  } = shot
  const cut = motion === 'chop' || motion === 'mince' || motion === 'grate'
  const tiny = motion === 'mince' || motion === 'grate' || food === 'onion'
  return (
    <>
      <Board />
      <ellipse cx="325" cy="214" rx="100" ry="13" fill="#864522" opacity=".25" />
      {cut ? (
        <g>
          <g transform="translate(269 177) rotate(-10) scale(1.49)">
            <g className="cut-whole">
              <Ingredient kind={food} whole />
            </g>
          </g>
          {[0, 1, 2, 3, 4, 5, 6].slice(0, tiny ? 7 : 4).map((i) => (
            <g key={i} transform={`translate(${327 + i * (tiny ? 17 : 32)} ${i % 2 ? 183 : 212})`}>
              <g className={i === 0 ? 'fresh-cut' : i % 2 ? 'cut-piece' : 'cut-piece cut-alt'}>
                <g transform={`rotate(${i % 2 ? 24 : -18}) scale(${tiny ? 0.52 : 1.05})`}>
                  <Ingredient kind={food} whole={food === 'pork' || food === 'chicken'} />
                </g>
              </g>
            </g>
          ))}
          {motion === 'grate' ? (
            <g className="grater">
              <g transform="translate(292 98) rotate(29)" stroke="#354550" strokeWidth="4">
                <rect x="-15" y="-95" width="30" height="96" rx="14" fill="#128677" />
                <rect x="-41" y="-25" width="82" height="120" rx="12" fill="#d2e5e5" />
                {[0, 1, 2, 3].map((i) => (
                  <path key={i} d={`M-27 ${i * 24 - 9}h54`} strokeWidth="9" />
                ))}
              </g>
            </g>
          ) : (
            <Knife />
          )}
          <g className="impact" fill="none" stroke="#fff8ca" strokeWidth="6">
            <path d="M236 124l-12-16m-3 34-20-9M339 154l13-18M353 165l21-6" />
          </g>
        </g>
      ) : (
        <>
          <g transform="translate(313 170) scale(2.08)">
            <Ingredient kind={food} whole={motion === 'clean'} />
          </g>
          <g transform="translate(410 199) rotate(29)">
            <Ingredient kind={food} />
          </g>
          {motion === 'dry' ? (
            <g className="pat-dry" stroke="#91afb2" strokeWidth="3">
              <path d="M244 97L381 106L414 180L275 171Z" fill="#fffef1" />
              <path d="M258 109L372 118L398 166L285 160Z" fill="none" strokeDasharray="4 6" />
            </g>
          ) : motion === 'clean' ? (
            <g className="pull-shell" stroke="#88442e" strokeWidth="4" fill="#ffb697">
              <path d="M254 135Q270 99 317 113L305 130Q275 124 254 135Z" />
              <path d="M264 139Q277 119 304 119" stroke="#674239" fill="none" />
            </g>
          ) : (
            <g className="peeler" transform="translate(320 140)">
              <path
                d="M0 0Q25 44 55 6T99 17"
                fill="none"
                stroke={food === 'garlic' ? '#fff6c5' : '#578446'}
                strokeWidth="14"
              />
              <g transform="rotate(38)" stroke="#3c4742" strokeWidth="4">
                <path d="M-30 13V-34L0-51 30-34V13Z" fill="none" />
                <path d="M0-47V-119" stroke="#208f7e" strokeWidth="19" />
                <rect x="-36" y="-7" width="72" height="20" rx="3" fill="#c7e5e3" />
              </g>
            </g>
          )}
        </>
      )}
    </>
  )
}

function Bowl() {
  return (
    <g stroke="#274e5c" strokeWidth="4">
      <path fill="#6394ac" d="M278 250V272Q324 284 381 272V250Z" />
      <path fill="#fffcec" d="M194 180Q209 269 330 265Q450 269 466 180Q347 236 194 180Z" />
      <path fill="#8bc4ce" stroke="none" d="M203 199Q240 264 358 255Q244 278 203 199Z" />
      <path d="M210 217Q330 257 450 217M198 197Q331 237 462 197" fill="none" stroke="#31748e" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${234 + i * 48} ${214 + (2 - Math.abs(i - 2)) * 7})`}>
          <path d="M-17 1Q-9-14 0 0Q9-14 17 1" fill="none" stroke="#397894" strokeWidth="4" />
        </g>
      ))}
    </g>
  )
}
export function BowlAction({ shot }: { shot: Shot }) {
  const { motion, food } = shot
  const wash = motion === 'wash',
    fluff = motion === 'fluff',
    crack = motion === 'crack'
  return (
    <>
      <ellipse cx="332" cy="270" rx="138" ry="18" fill="#a95e2b" opacity=".32" />
      <ellipse cx="330" cy="180" rx="136" ry="34" fill="#d6eded" stroke="#304b54" strokeWidth="4" />
      <ellipse
        cx="330"
        cy="185"
        rx="127"
        ry="27"
        fill={wash ? '#69d7ea' : fluff || crack ? '#fffdeb' : '#ffbc13'}
        stroke={wash ? '#3e92ab' : '#dc9835'}
        strokeWidth="2"
      />
      {wash ? (
        <g stroke="#446478" strokeWidth="4">
          <path d="M427-6V15Q427 47 384 47H348Q326 47 326 73" fill="none" strokeWidth="26" />
          <path
            d="M427-6V15Q427 47 384 47H348Q326 47 326 73"
            fill="none"
            stroke="#a9d4df"
            strokeWidth="18"
          />
          <rect x="307" y="65" width="38" height="14" rx="4" fill="#8bbccd" />
          <path d="M326 79V176" stroke="#5ecbe9" strokeWidth="22" opacity=".83" />
          <path
            className="water-fall"
            d="M321 83V176M331 89V172"
            stroke="#e1ffff"
            strokeWidth="5"
            strokeDasharray="16 14"
          />
        </g>
      ) : null}
      {wash || fluff
        ? Array.from({ length: 7 }, (_, i) => (
            <g
              key={i}
              transform={`translate(${245 + i * 28} ${i % 2 ? 171 : 151}) rotate(${i * 25 - 75}) scale(1.3)`}
            >
              <g className={i % 2 ? 'bob' : 'bob late'}>
                <Ingredient kind={food[i % food.length]} whole={wash} />
              </g>
            </g>
          ))
        : !crack && (
            <g>
              <g className="mix-surface">
                <path
                  d="M228 184Q265 165 321 171Q375 151 434 182Q406 200 337 194Q270 205 228 184"
                  fill="#ffd733"
                />
                <path
                  d="M260 185Q315 200 379 184M310 173Q359 166 401 177"
                  stroke="#fff4a1"
                  strokeWidth="6"
                  fill="none"
                />
                {food.includes('onion') &&
                  [0, 1, 2, 3].map((i) => (
                    <g key={i} transform={`translate(${250 + i * 49} ${i % 2 ? 186 : 175}) scale(.5)`}>
                      <Ingredient kind="onion" />
                    </g>
                  ))}
              </g>
            </g>
          )}
      {crack ? (
        <g>
          <g className="drop-egg" stroke="#d98610">
            <path d="M286 76Q318 84 314 105C301 152 361 159 348 109Q337 87 368 78Z" fill="#fff6b9" />
            <circle cx="331" cy="123" r="20" fill="#ffae11" />
          </g>
          {[-1, 1].map((side) => (
            <g key={side} transform={`translate(330 81) scale(${side} 1)`}>
              <path
                className="crack-shell"
                d="M0-37C75-36 85 37 0 39L13 20 1 4 16-13Z"
                fill="#ffcf86"
                stroke="#8e4927"
                strokeWidth="4"
              />
            </g>
          ))}
        </g>
      ) : (
        !wash && (
          <g className="beat">
            {fluff ? (
              <g stroke="#803e28" strokeWidth="4">
                <path
                  d="M317 172Q310 153 340 115L398 30Q411 21 418 39L375 128Q373 180 348 195Z"
                  fill="#df9249"
                />
              </g>
            ) : (
              <g transform="translate(332 130) rotate(28)">
                <g fill="none" stroke="#445965" strokeWidth="4">
                  <path d="M0-19C-115 84 115 84 0-19ZM0-19C-48 78 48 78 0-19ZM0-19V56" />
                </g>
                <rect
                  x="-14"
                  y="-140"
                  width="28"
                  height="133"
                  rx="13"
                  stroke="#53362b"
                  strokeWidth="4"
                  fill="#f16b39"
                />
                <path d="M-5-120V-44" stroke="#ffad63" strokeWidth="5" />
                <rect
                  x="-16"
                  y="-35"
                  width="32"
                  height="26"
                  rx="5"
                  fill="#b9d8d7"
                  stroke="#435467"
                  strokeWidth="4"
                />
              </g>
            )}
          </g>
        )
      )}
      {!crack && !fluff && (
        <g className="drops" fill={wash ? '#92e9f8' : '#ffca25'} stroke={wash ? '#408ba5' : '#dc8625'}>
          <path d="M257 151q-43-18-25-30q16-7 25 30M398 130q19-36 29-17q4 13-29 17" />
          <circle cx="267" cy="104" r="6" />
          <circle cx="448" cy="142" r="7" />
        </g>
      )}
      <Bowl />
    </>
  )
}
