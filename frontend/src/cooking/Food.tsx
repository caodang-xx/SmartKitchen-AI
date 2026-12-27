import type { Food } from './storyboard'

// Reusable hand-drawn ingredients, centred on (0,0) in a roughly 60 × 60 space.
export function Ingredient({ kind, whole = false }: { kind: Food; whole?: boolean }) {
  switch (kind) {
    case 'fish':
      return <g stroke="#36505a" strokeWidth="2">
        <path d="M-15 0L-29-13V13Z" fill="#f28a65"/>
        <path d="M-20 0Q1-30 28 0Q1 30-20 0Z" fill="#93c9ca"/>
        <path d="M10-11Q1 0 10 11M-6-6L0 0L-6 6" fill="none"/>
        <circle cx="16" cy="-3" r="2" fill="#263640"/>
      </g>
    case 'lemongrass':
      return <g transform="rotate(30)" strokeLinecap="round">
        {[-8,0,8].map(x=><g key={x}>
          <path d={`M${x} 22l${x/2} -47`} stroke="#659249" strokeWidth="6"/>
          <ellipse cx={x} cy="15" rx="4" ry="12" fill="#e2e69b" stroke="#779349"/>
        </g>)}
      </g>
    case 'pineapple':
      return <g stroke="#a26021" strokeWidth="2">
        {whole && <path d="M-5-10L-20-27L-4-21L0-34L6-20L20-27L5-9" fill="#478557"/>}
        <ellipse cy={whole?6:0} rx="21" ry="22" fill="#ffcc44"/>
        {whole?<path d="M-18-5L10 22M-7-14L18 11M-18 11L7-14M-10 22L18-5" fill="none"/>:<circle r="7" fill="#fff2af"/>}
      </g>
    case 'sprouts':
      return <g>{[-18,-6,6,18].map(x=><g key={x} transform={`translate(${x} 0) rotate(${x})`}>
        <path d="M0 22Q-10 4 0-17" stroke="#937942" strokeWidth="6" fill="none"/>
        <path d="M0 22Q-10 4 0-17" stroke="#fffbe0" strokeWidth="4" fill="none"/>
        <ellipse cy="-18" rx="5" ry="7" fill="#d7cf5b" stroke="#846522"/>
      </g>)}</g>
    case 'noodles':
      return <g fill="none">{[-12,-6,0,6,12].map(y=><g key={y} transform={`translate(0 ${y})`}>
        <path d="M-24 5C-14-21 11 17 23-5" stroke="#b4976d" strokeWidth="7"/>
        <path d="M-24 5C-14-21 11 17 23-5" stroke="#fffdf4" strokeWidth="5"/>
      </g>)}</g>
    case 'cucumber':
      return <g transform="rotate(35)">
        <ellipse rx={whole?13:22} ry={whole?30:19} fill={whole?'#65ab55':'#dbf2a6'} stroke="#327543" strokeWidth="5"/>
        {[-1,0,1].map(i=><ellipse key={i} cx={i*7} rx="2" ry="5" fill="#fffcdd"/>)}
      </g>
    case 'broccoli':
    case 'cauliflower':
      return <g stroke="#446740" strokeWidth="2">
        <path d="M-5 26L-8 2L-21-9L0-5L22-10L7 6L5 26Z" fill="#b1ce77"/>
        {[-15,0,15].map(x=><circle key={x} cx={x} cy={x?-6:-16} r="13" fill={kind==='broccoli'?'#519048':'#fff2c9'}/>)}
      </g>
    case 'beans':
      return <g fill="none" strokeLinecap="round">
        {[-10,0,10].map(x=><g key={x} transform={`translate(${x} 0)`}>
          <path d="M-12 24Q12 6 10-24" stroke="#42692d" strokeWidth="9"/>
          <path d="M-12 24Q12 6 10-24" stroke="#9cc851" strokeWidth="5"/>
        </g>)}
      </g>
    case 'gourd':
    case 'bitter':
    case 'radish':
    case 'aubergine':
    case 'potato':
    case 'lemon': {
      const skin = {gourd:'#8ab853',bitter:'#4b912c',radish:'#eee8ce',aubergine:'#723970',potato:'#c08a49',lemon:'#9eb939'}[kind]
      return <g stroke="#69482f" strokeWidth="2" transform="rotate(28)">
        <ellipse rx={whole?17:23} ry={whole?32:19} fill={skin}/>
        {whole ? <path d="M-6-30L0-39L7-29Z" fill="#43833a"/> :
          <ellipse rx="18" ry="14" fill={kind==='bitter'?'#bcd974':'#fff2bd'} stroke="none"/>}
        {[-1,0,1].map(i=><circle key={i} cx={i*9} cy={i?2:-4} r="2" fill="#d9b77b" stroke="none"/>)}
      </g>
    }
    case 'beef':
      return (
        <g stroke="#773327" strokeWidth="2.5">
          <path
            fill={whole ? '#e4544d' : '#984328'}
            d="M-29 5Q-36-6-23-14L7-24Q24-27 30-8Q36 4 17 11L-7 21Q-23 26-29 5"
          />
          <path
            d="M-24 5Q-6-9 6-6T25-7M-17 13L-2 6"
            stroke={whole ? '#ffcebc' : '#df885a'}
            strokeWidth="4"
            fill="none"
          />
        </g>
      )
    case 'bulb':
      return whole ? (
        <g stroke="#98542a" fill="#ffbd58">
          <path d="M0-33C-3-17-32-19-29 6C-26 33 28 33 29 6C30-17 4-19 0-33Z" />
          <path d="M0-23Q-32 3-4 24M2-23Q30 4 5 24" fill="none" />
        </g>
      ) : (
        <g stroke="#aa713f" strokeWidth="12" fill="none">
          {[12, 21, 30].map((r) => (
            <g key={r}>
              <path d={`M${-r} -8a${r} ${r} 0 0 0 ${r * 2} 0`} />
              <path d={`M${-r} -8a${r} ${r} 0 0 0 ${r * 2} 0`} stroke="#fff6cf" strokeWidth="8" />
            </g>
          ))}
        </g>
      )
    case 'tomato':
      return whole ? (
        <g stroke="#a33120">
          <path fill="#fb5432" d="M0-21C20-32 37-9 29 11S-12 33-25 16C-40-4-23-33 0-21Z" />
          <path fill="#d8391d" stroke="none" d="M23-14C30 9 7 24-21 17C-4 35 42 22 23-14" />
          <path
            fill="#60a639"
            stroke="#315f31"
            d="M-3-22Q-8-29-17-28L-10-22-21-15-4-19 1-11 4-21 17-18Q15-23 6-25L8-32Q1-32-3-22Z"
          />
          <path stroke="#ffbca0" strokeWidth="4" fill="none" d="M-20 1Q-19-7-14-9" />
        </g>
      ) : (
        <g stroke="#af311a">
          <path fill="#ea3f20" d="M-29-6Q-23 34 13 18Q26 12 29-9Z" />
          <path fill="#ff7450" d="M-29-6Q-9-15 29-9C15 19-16 23-29-6Z" />
          <path
            fill="#ffd18e"
            stroke="none"
            d="M-23-6Q-8-7-4 1L-3-8 3-8 4 1Q12-9 22-7Q11 0 8 7L-9 8Z"
          />
          <path d="M-13 2l2 1m20-2 2-1M0 5v1" stroke="#fff3b4" strokeWidth="3" />
        </g>
      )
    case 'egg':
      return (
        <g stroke="#be7113">
          <path
            fill="#ffcb27"
            d="M-19 14C-34 13-33-10-21-10Q-17-24-1-15Q12-26 19-9C37-9 31 13 20 12Q13 23 1 14Q-12 23-19 14Z"
          />
          <path d="M-23 1Q-20-9-11-4L-5-9M5 8Q8 0 16 1" strokeWidth="4" stroke="#fff098" fill="none" />
        </g>
      )
    case 'onion':
      return whole ? (
        <g fill="none" strokeWidth="8">
          {[-9, 0, 10].map((x, i) => (
            <g key={x} transform={'rotate(' + (i * 11 - 10) + ')'}>
              <path stroke="#388435" d={`M${x} 8v-39`} />
              <path stroke="#d7f2a9" d={`M${x} 24V8`} />
              <path strokeWidth="2" stroke="#a97636" d={`M${x} 27v6`} />
            </g>
          ))}
        </g>
      ) : (
        <g stroke="#216032" fill="#79c740" strokeWidth="3">
          <path d="M-22-12l15-5 5 13-15 5zm25 14 15-3 4 12-17 4Z" />
          <ellipse cx="-10" cy="12" rx="8" ry="6" fill="#dbf6a6" />
          <ellipse cx="13" cy="-12" rx="7" ry="5" fill="#c7ed69" />
        </g>
      )
    case 'garlic':
      return whole ? (
        <g fill="#fff6d6" stroke="#a36e46">
          <path d="M-5-26Q-3-16-16-11C-35-6-27 22-11 18Q4 24 12 18C33 19 32-9 15-11Q5-14 4-26Z" />
          <path d="M-10 18Q-18 1-4-12M11 18Q19 5 4-12" stroke="#ce9465" fill="none" />
        </g>
      ) : (
        <g fill="#ffe198" stroke="#b16c26">
          <path d="M-27-3L-14-17-5-6-16 5ZM-8 6L2-7 15 3 8 16ZM7-15L24-14 26-4 11-6Z" />
        </g>
      )
    case 'ginger':
    case 'carrot':
      return (
        <g
          stroke={kind === 'ginger' ? '#b47425' : '#bd4e17'}
          fill={kind === 'ginger' ? '#ffdf88' : '#ff8b25'}
        >
          {whole ? (
            <>
              <path d="M-28-8Q-26-24 2-11L31 8Q30 13 0 11Q-31 11-28-8Z" />
              <path d="M-13-12l-3 8M1 2l-1 8" fill="none" />
            </>
          ) : (
            <path d="M-25-18L12 6 6 13-29-11ZM-2-18L27 3 23 10-9-13ZM-18 3L5 14 1 20-23 9Z" />
          )}
        </g>
      )
    case 'spinach':
    case 'greens':
    case 'cabbage': {
      const light = kind === 'cabbage'
      return (
        <g
          stroke={light ? '#5a8d35' : '#246343'}
          fill={light ? '#c9e882' : kind === 'spinach' ? '#398c49' : '#65b743'}
        >
          {[-39, 8, 47].map((a) => (
            <g key={a} transform={'rotate(' + a + ' 0 15)'}>
              <path
                d={
                  kind === 'spinach'
                    ? 'M0 16Q-17 0 0-32Q17-19 0 16'
                    : 'M0 20Q-23 5-14-8Q-24-21-8-24Q3-37 12-23Q25-20 15-7Q20 5 0 20Z'
                }
              />
              <path
                d="M0 26V-15M0 2l-8-9M0 10L9-3"
                stroke={light ? '#fcffda' : '#b9e676'}
                strokeWidth="3"
                fill="none"
              />
            </g>
          ))}
        </g>
      )
    }
    case 'pumpkin':
      return whole ? (
        <g stroke="#ab521e" fill="#ff8e10">
          <ellipse rx="30" ry="23" />
          <ellipse rx="18" ry="24" />
          <ellipse rx="8" ry="25" />
          <path d="M-4-22l1-9 8-1-1 11Z" fill="#668239" stroke="#4d692f" />
        </g>
      ) : (
        <Cube tone={['#ffae1c', '#ffdc5a', '#f47c0d', '#bc5b0a']} />
      )
    case 'tofu':
      return <Cube tone={['#fff3c9', '#fffbe5', '#f4cb91', '#ae7136']} />
    case 'gold':
      return <Cube tone={['#ffb93b', '#ffda69', '#eb8024', '#b7571a']} />
    case 'shrimp':
      return (
        <g stroke={whole ? '#79595c' : '#ac3518'}>
          <path
            fill={whole ? '#e1bdb0' : '#ff7737'}
            d="M7 13Q-12 15-10 2Q-7-10 11-3C35 5 26-29 2-27C-32-27-38 15-13 23Q1 29 13 18Z"
          />
          <path fill={whole ? '#ce9485' : '#ed501f'} d="M7 14Q19 0 30 8L24 14 31 20Q20 24 10 19Z" />
          <path
            fill="none"
            stroke="#ffebbf"
            strokeWidth="4"
            d="M-6-22L-4-9M-18-13L-12-6M-22 1L-14 2M-18 14L-13 11M-6 20L-4 16"
          />
        </g>
      )
    case 'chicken':
    case 'pork':
      return (
        <g fill={whole ? '#f79a87' : kind === 'pork' ? '#c27242' : '#efa355'} stroke="#944429">
          <path d="M-24 13Q-33 6-20-11L-1-21Q10-26 20-15L29-2Q32 10 15 12L0 19Q-14 25-24 13Z" />
          <path
            d="M-19 6Q-14 13-5 7L13-3Q18-6 17-10"
            fill="none"
            stroke={whole ? '#ffe1c9' : '#ffcb83'}
            strokeWidth="6"
          />
        </g>
      )
    case 'mushroom':
      return (
        <g stroke="#77402b">
          <path d="M-8 0L-12 19Q0 28 12 19L8-2" fill="#ffebbb" />
          <path d="M-28-2C-25-33 25-33 28-2Q28 9 0 6Q-28 9-28-2Z" fill="#ac6635" />
          <path stroke="#ffe2a4" strokeWidth="4" d="M-8-15L6-5M-8-6L7-15" />
        </g>
      )
    case 'rice':
      return (
        <g fill="#fffdf4" stroke="#d2a462" strokeWidth="1.2">
          {Array.from({ length: 17 }, (_, i) => (
            <ellipse
              key={i}
              cx={Math.sin(i * 2.4) * Math.sqrt(i) * 5}
              cy={Math.cos(i * 2.4) * Math.sqrt(i) * 4}
              rx="7"
              ry="3.7"
              transform={'rotate(' + (i % 2 ? 25 : -25) + ')'}
            />
          ))}
        </g>
      )
    case 'omelette':
      return (
        <g stroke="#a8541e">
          <path
            d="M-32-5Q-28-17-18-16Q-7-26 8-19Q25-19 29-9Q39 3 25 11Q20 21 9 18Q-7 26-16 17Q-34 17-32-5Z"
            fill="#ffc12a"
          />
          <path d="M-27-4Q-14-14 0-12M6 10l13-5" stroke="#fff297" strokeWidth="5" />
          <path strokeWidth="3" stroke="#509447" d="M-14 8l4-5M1-6l3 4M15-9l-3 2" />
        </g>
      )
  }
}
function Cube({ tone: [front, top, side, line] }: { tone: string[] }) {
  return (
    <g stroke={line}>
      <path fill={front} d="M-25-12L9-8V22L-25 16Z" />
      <path fill={top} d="M-25-12L-8-23 25-18 9-8Z" />
      <path fill={side} d="M9-8L25-18V11L9 22Z" />
      <path d="M-15 0h2m9 10h1" strokeWidth="3" opacity=".45" />
    </g>
  )
}
