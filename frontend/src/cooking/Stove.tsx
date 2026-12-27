import { Ingredient } from './Food'
import type { Food, Shot } from './storyboard'

function Burner() {
  return (
    <g stroke="#532f23" strokeWidth="3.6">
      <ellipse cx="327" cy="277" rx="190" ry="18" fill="#8c401c" opacity=".24" stroke="none" />
      <rect x="166" y="232" width="320" height="50" rx="12" fill="#0c7169" />
      <path d="M166 238L195 210Q199 206 207 206H442Q449 206 455 211L485 238Z" fill="#8dd1bc" />
      <path d="M181 247H467" stroke="#68b9a5" strokeWidth="5" />
      <circle cx="430" cy="260" r="17" fill="#ffefca" />
      <path d="M430 258l7-10" strokeWidth="6" />
      <path d="M193 259h46m-46 8h26" stroke="#154d49" strokeWidth="5" />
      <ellipse cx="326" cy="224" rx="113" ry="17" fill="#463c3e" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <g key={i} transform={`translate(${247 + i * 26} 230)`} stroke="none">
          <g className={i % 2 ? 'flame late' : 'flame'}>
            <path d="M0 1Q-25-4 0-47Q27-5 0 1" fill="#ff7723" />
            <path d="M0 0Q-16-3 1-25Q17-3 0 0" fill="#ffe552" />
          </g>
        </g>
      ))}
    </g>
  )
}
function Steam() {
  return (
    <g stroke="#fffef2" strokeWidth="9" fill="none">
      {[-1, 0, 1].map((i) => (
        <g key={i} transform={'translate(' + (330 + i * 73) + ' 130)'}>
          <path
            className="vapour"
            style={{ animationDelay: (i - 1) * 0.67 + 's' }}
            d="M0 0C-40-29 27-31-1-64"
          />
        </g>
      ))}
    </g>
  )
}
function Pour({ motion }: { motion: Shot['motion'] }) {
  const egg = motion === 'egg' || motion === 'eggSoup'
  const sauce = motion === 'sauce'
  return (
    <>
      {egg && (
        <g className="egg-pool">
          <path
            d="M243 168Q216 144 288 151Q310 137 341 151Q383 143 414 166Q433 186 368 177Q322 195 291 173Q267 181 243 168"
            fill="#ffd132"
            stroke="#e58a11"
          />
          <path
            d="M267 165Q295 154 309 164M372 162l17 6"
            fill="none"
            stroke="#fff7bc"
            strokeWidth="5"
          />
        </g>
      )}
      <g className="liquid" fill="none">
        <path
          d="M310 82Q346 89 343 179"
          stroke={egg ? '#e7880c' : sauce ? '#7d351f' : '#429cae'}
          strokeWidth={sauce ? 10 : 24}
        />
        <path
          d="M310 82Q346 89 343 179"
          stroke={egg ? '#ffc315' : sauce ? '#c76124' : '#79d7f7'}
          strokeWidth={sauce ? 5 : 19}
        />
        <path
          className="water-fall"
          d="M313 81Q348 86 347 179"
          stroke="#fffcd3"
          strokeWidth="4"
          strokeDasharray="13 27"
        />
      </g>
      <g className="tilt" strokeWidth="4">
        {sauce ? (
          <g transform="translate(314 83) rotate(-63)" stroke="#73331b">
            <path d="M-12 0V-40L-25-54V-132H25V-54L12-40V0Z" fill="#a64d26" />
            <path d="M-23-66H23V-113H-23Z" fill="#ffce60" />
            <path d="M-13-90Q0-101 7-91L16-97V-83L7-88Q0-79-13-90" fill="#b13116" stroke="none" />
            <rect x="-17" y="-22" width="34" height="18" rx="3" fill="#ef6142" />
          </g>
        ) : (
          <g transform="translate(249 68) rotate(27)" stroke="#344c5a">
            <path d="M-83-13Q-72 87 72-6Z" fill="#fdf8e9" />
            <path d="M-70 9Q-30 51 37 15" stroke="#519ab0" fill="none" strokeWidth="7" />
            <ellipse rx="80" ry="25" cy="-11" fill="#eafffb" />
            <ellipse
              cx="6"
              cy="-6"
              rx="70"
              ry="18"
              fill={egg ? '#ffbf0a' : '#87dbef'}
              stroke={egg ? '#e78908' : '#579cce'}
            />
            <path d="M-42-14Q-18-20 23-14" fill="none" stroke="#fff7b2" strokeWidth="6" />
          </g>
        )}
      </g>
    </>
  )
}

function Sprinkle({ green }: { green: boolean }) {
  return (
    <>
      {green ? (
        <g className="pinch" transform="translate(294 54) rotate(15)">
          <path d="M-78-12Q-60 53 77-7Z" fill="#fff5d2" stroke="#304e52" strokeWidth="4" />
          <ellipse rx="78" cy="-10" ry="15" fill="#e7efcc" stroke="#304e52" strokeWidth="4" />
          {[-39, 0, 39].map((x) => (
            <g key={x} transform={'translate(' + x + ' -13) scale(.82)'}>
              <Ingredient kind="onion" />
            </g>
          ))}
        </g>
      ) : (
        <g className="shake" stroke="#504037" strokeWidth="4">
          <g transform="translate(330 95) rotate(-32)">
            <rect x="-29" y="-86" width="58" height="84" rx="15" fill="#fffcf0" />
            <path fill="#ffd454" stroke="none" d="M-27-47H27V-22H-27Z" />
            <path d="M-28-15H28L22 4H-22Z" fill="#e36130" />
            <path d="M-13 4h1M0 4h1M12 4h1" strokeWidth="5" />
          </g>
        </g>
      )}
      {Array.from({ length: green ? 8 : 16 }, (_, i) => (
        <g key={i} transform={`translate(${352 + Math.sin(i * 6.93) * 55} 81)`}>
          <g className="sprinkle" style={{ animationDelay: -i * 0.16 + 's' }}>
            {green ? (
              <g transform="scale(.39)">
                <Ingredient kind="onion" />
              </g>
            ) : (
              <rect width="7" height="7" rx="2" fill="white" stroke="#b49974" strokeWidth="1.6" />
            )}
          </g>
        </g>
      ))}
    </>
  )
}

function Pieces({ food, action }: { food: Food[]; action: string }) {
  if (food[0] === 'omelette')
    return (
      <g transform="translate(328 151)">
        <g className={action === 'flip' ? 'flip-egg' : ''}>
          <g transform="scale(3.6 1.65)">
            <Ingredient kind="omelette" />
          </g>
        </g>
      </g>
    )
  return (
    <>
      {[
        [-82, 0],
        [-52, -18],
        [-6, -17],
        [44, -15],
        [78, 0],
        [-56, 12],
        [-14, 7],
        [32, 7],
        [64, 11],
        [2, -6],
      ].map(([x, y], i) => {
        const f = food[i % food.length]
        const size =
          f === 'garlic' || f === 'ginger' ? 0.6 : f === 'onion' ? 0.45 : f === 'rice' ? 1.19 : 0.95
        return (
          <g key={i} transform={`translate(${326 + x} ${157 + y})`}>
            <g className={action} style={{ animationDelay: -(i * 0.41) + 's' }}>
              <g transform={`rotate(${((i * 41) % 65) - 26}) scale(${size})`}>
                <Ingredient kind={f} />
                {action === 'golden' && f === 'tofu' && (
                  <g className="brown">
                    <Ingredient kind="gold" />
                  </g>
                )}
              </g>
            </g>
          </g>
        )
      })}
    </>
  )
}
export function Stove({ shot: { motion, food } }: { shot: Shot }) {
  if (motion==='stuff') return <g transform="translate(326 200)">
    <rect x="-185" y="-38" width="370" height="108" rx="26" fill="#ce8748" stroke="#723a29" strokeWidth="5"/>
    {[-100,0,100].map((x,i)=><g key={x} transform={`translate(${x} 8)`}>
      <g transform="scale(1.85)"><Ingredient kind={food[0]}/></g>
      <g className="fill-food" style={{animationDelay:i*.32+'s'}}><Ingredient kind={food[1]}/></g>
    </g>)}
  </g>
  if (motion==='steam'||motion==='roast') return <g>
    <Burner/>
    <rect x="192" y="161" width="268" height="56" rx="18" fill="#b0492c" stroke="#573527" strokeWidth="4"/>
    <ellipse cx="326" cy="161" rx="136" ry="39" fill="#393e3b" stroke="#f5b65d" strokeWidth="6"/>
    {[-70,0,70].map((x,i)=><g key={x} transform={`translate(${326+x} 153)`}>
      <g className={motion==='roast'?'turn-food':''}><Ingredient whole kind={food[i%food.length]}/></g>
    </g>)}
    {motion==='steam' && <path d="M188 155Q201 53 326 53T464 155Q326 207 188 155" fill="#c4f4fa" fillOpacity=".32" stroke="#385354" strokeWidth="5"/>}
    <Steam/>
  </g>
  const serving = motion === 'serve' || motion === 'serveSoup'
  const soup = motion.endsWith('Soup') || motion === 'boil' || motion === 'water'
  const pour = ['egg', 'eggSoup', 'water', 'sauce'].includes(motion)
  const sprinkle = ['salt', 'herbs', 'saltSoup', 'herbsSoup'].includes(motion)
  const stir = motion === 'stir' || motion === 'boil'
  const action = serving
    ? ''
    : motion === 'stir'
      ? 'toss'
      : motion === 'fry'
        ? 'golden'
        : motion === 'flip'
          ? 'flip'
          : soup
            ? 'simmer'
            : 'bob'
  return (
    <>
      {!serving && <Burner />}
      <g
        transform={serving ? 'translate(0 32)' : 'translate(0 0)'}
        stroke={serving ? '#24596c' : '#413131'}
        strokeWidth="4"
      >
        {serving ? (
          <ellipse cx="326" cy="200" rx="175" ry="24" fill="#9d4518" stroke="none" opacity=".27" />
        ) : soup ? (
          <path d="M200 155h-35q-34 0-13 23l59 5m237-28h35q34 0 13 23l-59 5" fill="#7c5446" />
        ) : (
          <path d="M446 159L578 98Q593 92 599 102Q610 119 593 124L460 177Z" fill="#895332" />
        )}
        {!soup && !serving && <path d="M495 144l87-36" stroke="#cc8851" strokeWidth="6" />}
        <ellipse
          cx="326"
          cy="158"
          rx={soup ? 134 : 154}
          ry={serving ? 58 : 39}
          fill={serving ? '#fff8db' : soup ? '#f6e2ac' : '#45525a'}
        />
        <ellipse
          cx="326"
          cy="160"
          rx={soup ? 123 : 136}
          ry={serving ? 49 : 30}
          fill={
            soup ? (food.includes('rice') ? '#fdf3c8' : '#ffc348') : serving ? '#fffdf7' : '#674436'
          }
          stroke={soup || serving ? '#b7793a' : '#33373a'}
        />
        {!pour && !sprinkle && <Steam />}
        <Pieces food={food} action={action} />
        {soup &&
          !serving &&
          [0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i} transform={`translate(${226 + 40 * i} ${168 - (i % 2) * 15})`}>
              <circle
                className="bubble"
                style={{ animationDelay: -0.59 * i + 's' }}
                r={7 + (i % 3) * 3}
                stroke="#fff7cc"
                strokeWidth="3"
                fill="#fffadf77"
              />
            </g>
          ))}
        {(motion === 'fry' || motion === 'stir') && (
          <g className="sizzle" stroke="#ffed84" strokeWidth="5" fill="none">
            <path d="M217 126l-18-23m29 9-4-18M443 124l4-18M455 129l21-17" />
            <circle cx="225" cy="141" r="6" />
            <circle cx="412" cy="120" r="4" />
          </g>
        )}
        {stir && (
          <g className={soup ? 'ladle' : 'spatula'}>
            <path
              fill="#d58a43"
              stroke="#6e391f"
              d="M325 166L344 123Q348 110 366 110L446 39Q461 28 469 42Q476 50 466 61L392 132Q396 156 364 176Z"
            />
            <path
              d="M374 115L451 49M345 153L354 134M357 159L370 139"
              stroke="#ffbd68"
              strokeWidth="5"
            />
            <path d="M346 126Q362 134 381 155" stroke="#944f2b" fill="none" strokeWidth="3" />
          </g>
        )}
        {pour && <Pour motion={motion} />}
        {sprinkle && <Sprinkle green={motion.startsWith('herbs')} />}
        {serving ? (
          <>
            <path d="M172 164Q326 258 480 164Q456 241 326 241Q195 241 172 164Z" fill="#fffae8" />
            <path d="M190 185Q326 259 462 185" fill="none" stroke="#428195" strokeWidth="6" />
          </>
        ) : soup ? (
          <g>
            <path
              d="M192 158Q326 222 460 158L451 194Q446 218 412 219H240Q207 219 200 194Z"
              fill="#ec5730"
            />
            <path
              d="M207 178Q333 225 445 177M228 200l13 5"
              fill="none"
              stroke="#ffa14a"
              strokeWidth="6"
            />
          </g>
        ) : (
          <>
            <path d="M172 155Q326 225 480 155Q464 205 410 217H242Q186 202 172 155Z" fill="#303e4e" />
            <path d="M184 167Q320 220 468 167" fill="none" stroke="#86949e" />
            <path d="M204 187q15 10 48 17" fill="none" stroke="#68727a" strokeWidth="5" />
          </>
        )}
      </g>
      {serving &&
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <g key={i} transform={`translate(${179 + i * 39} 30)`}>
            <path
              className="confetti"
              style={{ animationDelay: -i * 0.67 + 's' }}
              d="M0 0l3 10"
              stroke={['#f96834', '#097b66', '#eea015'][i % 3]}
              strokeWidth="8"
            />
          </g>
        ))}
    </>
  )
}
