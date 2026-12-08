import React from 'react';

// Hand-built SVG artwork for PoultryMind (no image files needed, scales crisply at any size).

const SHELL = '#fffaf0';
const SHELL_SHADE = '#f1e3c6';
const YOLK = '#f5b82e';
const COMB = '#e5484d';
const INK = '#0f3d2e';

export function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label="PoultryMind logo">
      <rect width="40" height="40" rx="11" fill="#1f9d55" />
      <path d="M20 12c-5.2 0-8.6 5.8-8.6 10.6C11.4 27.6 15 31 20 31s8.6-3.4 8.6-8.4C28.6 17.8 25.2 12 20 12z" fill={SHELL} />
      <circle cx="20" cy="23.5" r="4.4" fill={YOLK} />
      <path d="M20 12c0-3 1.8-5 4.6-5.4-.2 3-1.8 5-4.6 5.4z" fill="#8ee0a8" />
      <path d="M20 12c0-2.4-1.4-4.2-3.8-4.6.1 2.6 1.4 4.2 3.8 4.6z" fill="#c8f2d6" />
    </svg>
  );
}

export function Egg({ x = 0, y = 0, s = 1, fill = SHELL, shade = SHELL_SHADE }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0-20C11-20 17-4 17 6c0 10-8 15-17 15S-17 16-17 6C-17-4-11-20 0-20z" fill={fill} />
      <path d="M-17 6C-17 16-9 21 0 21S17 16 17 6c-4 7-10 10-17 10S-13 13-17 6z" fill={shade} opacity=".75" />
      <ellipse cx="-6" cy="-6" rx="3" ry="6" fill="#fff" opacity=".55" transform="rotate(15 -6 -6)" />
    </g>
  );
}

// A hen facing right. Origin is at her feet, centred.
export function Hen({ x = 0, y = 0, s = 1, flip = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx="2" cy="26" rx="56" ry="7" fill="#000" opacity=".16" />
      {/* legs */}
      <g stroke={YOLK} strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M-10 -4V22M-10 22l-9 3M-10 22l1 6M-10 22l8 3" />
        <path d="M16 -4V22M16 22l-9 3M16 22l1 6M16 22l8 3" />
      </g>
      {/* tail feathers */}
      <path d="M-52-40C-82-62-96-92-76-106c4 18 14 34 28 46z" fill="#e6d2ad" />
      <path d="M-50-34C-88-46-110-66-104-88c14 10 34 28 56 44z" fill="#f1e3c6" />
      {/* body */}
      <path d="M-62-32C-62-76-20-92 22-80c26 8 36 36 20 58C26 2-36 8-54-12-60-20-62-26-62-32z" fill={SHELL} />
      <path d="M-54-12C-36 8 26 2 42-22c-6 8-14 16-26 20-22 8-52 4-70-10z" fill={SHELL_SHADE} opacity=".7" />
      {/* wing */}
      <path d="M-34-46C-10-62 26-54 32-32 16-18-18-20-34-46z" fill="#f1e3c6" stroke="#e0cba3" strokeWidth="2" />
      <path d="M-18-40c10-6 24-4 32 4" stroke="#e0cba3" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* neck + head */}
      <path d="M22-78c14-4 26 2 30 14-8 6-20 6-30 0z" fill={SHELL} />
      <circle cx="42" cy="-90" r="19" fill={SHELL} />
      {/* comb */}
      <circle cx="33" cy="-110" r="8" fill={COMB} />
      <circle cx="44" cy="-114" r="8.5" fill={COMB} />
      <circle cx="55" cy="-108" r="7" fill={COMB} />
      {/* beak, wattle, eye */}
      <path d="M58-94L78-86 58-80z" fill={YOLK} />
      <path d="M58-80L78-86" stroke="#d99a12" strokeWidth="1.5" />
      <ellipse cx="55" cy="-72" rx="5.5" ry="9" fill={COMB} />
      <circle cx="49" cy="-95" r="3.4" fill={INK} />
      <circle cx="50" cy="-96" r="1.1" fill="#fff" />
      <ellipse cx="38" cy="-84" rx="5" ry="3" fill="#ffb4a8" opacity=".7" />
    </g>
  );
}

function Chick({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="16" rx="18" ry="4" fill="#000" opacity=".16" />
      <circle cx="0" cy="-2" r="15" fill="#ffd45e" />
      <circle cx="12" cy="-14" r="10" fill="#ffd45e" />
      <path d="M20-15l9 3-9 4z" fill="#f08a24" />
      <circle cx="15" cy="-16" r="2" fill={INK} />
      <path d="M-14 0c-6-2-9-8-8-12 6 2 9 6 8 12z" fill="#f2c13a" />
      <path d="M-4 13v6M4 13v6" stroke="#f08a24" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Barn({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-34" y="-86" width="28" height="86" rx="3" fill="#e4ece6" className="silo" />
      <path d="M-36-86a16 12 0 0 1 32 0z" fill="#b9c8be" className="silo-top" />
      <rect x="0" y="-62" width="132" height="62" fill="#cf4a3a" className="barn-body" />
      <path d="M-8-62L66-112 140-62z" fill="#8f2f28" className="barn-roof" />
      <path d="M66-112L140-62h-9L66-102 1-62h-9z" fill="#fff" opacity=".9" />
      <rect x="50" y="-90" width="32" height="22" rx="2" fill="#3a1713" stroke="#fff" strokeWidth="3" className="barn-win" />
      <path d="M66-90v22M50-79h32" stroke="#fff" strokeWidth="2" />
      <rect x="44" y="-40" width="44" height="40" fill="#b13d31" stroke="#fff" strokeWidth="3.5" className="barn-door" />
      <path d="M44-40l44 40M88-40L44 0" stroke="#fff" strokeWidth="3" />
    </g>
  );
}

function Tree({ x, y, s = 1, tone = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-5" y="-30" width="10" height="34" rx="4" className="tree-trunk" fill="#8a5a2b" />
      <circle cx="0" cy="-58" r="34" className={`tree-canopy tree-${tone}`} fill="#2f9e5b" />
      <circle cx="-20" cy="-42" r="22" className={`tree-canopy tree-${tone}`} fill="#2f9e5b" />
      <circle cx="21" cy="-44" r="23" className={`tree-canopy tree-${tone}`} fill="#2f9e5b" />
      <circle cx="-9" cy="-70" r="9" fill="#fff" opacity=".14" />
    </g>
  );
}

function Flower({ x, y, c = '#ff6b8b', s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V-16" stroke="#2c8a50" strokeWidth="2.4" strokeLinecap="round" />
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="0" cy="-23" r="5" fill={c} transform={`rotate(${a} 0 -18) translate(0 -4)`} />)}
      <circle cx="0" cy="-18" r="3.3" fill="#ffd54a" />
    </g>
  );
}

function Fence({ x, y, n = 7 }) {
  const posts = Array.from({ length: n }, (_, i) => i * 30);
  return (
    <g transform={`translate(${x} ${y})`} className="fence" fill="#ffffff" opacity=".92">
      <rect x="0" y="-26" width={(n - 1) * 30 + 8} height="4" rx="2" />
      <rect x="0" y="-12" width={(n - 1) * 30 + 8} height="4" rx="2" />
      {posts.map((px) => <rect key={px} x={px} y="-34" width="8" height="34" rx="3" />)}
    </g>
  );
}

function Nest({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="16" rx="64" ry="9" fill="#000" opacity=".15" />
      <Egg x={-24} y={-6} s={1.15} />
      <Egg x={4} y={-12} s={1.25} fill="#f0d4ab" shade="#d9b585" />
      <Egg x={30} y={-4} s={1.1} />
      <path d="M-62 2C-60 24-30 34 0 34S60 24 62 2C42 14-42 14-62 2z" fill="#b8803f" />
      <path d="M-62 2C-42-6-20 2 0 0S42-6 62 2c-20 12-104 12-124 0z" fill="#d59a52" />
      <path d="M-50 12l14 12M-26 18l8 14M0 20v14M26 18l-8 14M50 12L36 24" stroke="#8c5a24" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

const STARS = [[90, 70, 2.4], [210, 150, 1.8], [330, 60, 2.2], [470, 120, 1.6], [560, 40, 2.6], [820, 80, 2], [930, 160, 1.7], [1060, 60, 2.5], [1180, 130, 1.9],
  [1290, 70, 2.3], [1380, 160, 1.7], [150, 250, 1.6], [420, 240, 2], [980, 280, 1.8], [1240, 300, 2.2], [700, 40, 1.8], [640, 300, 1.5], [1340, 40, 1.9]];

function SkyAndLights({ w, h, sunX, sunY, sunR, id }) {
  return (
    <>
      <defs>
        <linearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sky-a" /><stop offset=".55" className="sky-b" /><stop offset="1" className="sky-c" />
        </linearGradient>
        <radialGradient id={`glow${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0" className="glow-in" /><stop offset="1" className="glow-out" />
        </radialGradient>
        <linearGradient id={`sunb${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe27a" /><stop offset="1" stopColor="#ffa91f" /></linearGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#sky${id})`} />
      <g className="stars" fill="#fff">{STARS.map(([sx, sy, r], i) => <circle key={i} cx={sx * (w / 1440)} cy={sy * (h / 900)} r={r} />)}</g>
      <circle cx={sunX} cy={sunY} r={sunR * 2.6} fill={`url(#glow${id})`} />
      <g className="sun-g"><circle className="sun" cx={sunX} cy={sunY} r={sunR} fill={`url(#sunb${id})`} /><circle cx={sunX - sunR * 0.3} cy={sunY - sunR * 0.3} r={sunR * 0.3} fill="#fff" opacity=".25" /></g>
      <g className="moon-g">
        <circle cx={sunX} cy={sunY} r={sunR * 0.85} fill="#fff6d6" />
        <circle cx={sunX - 16} cy={sunY - 10} r={9} fill="#eadfae" /><circle cx={sunX + 18} cy={sunY + 14} r={13} fill="#eadfae" /><circle cx={sunX + 6} cy={sunY - 26} r={6} fill="#eadfae" />
      </g>
    </>
  );
}

const Cloud = ({ x, y, s = 1, cls }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className={`cloud ${cls}`}>
      <ellipse cx="0" cy="0" rx="62" ry="17" /><ellipse cx="34" cy="-14" rx="36" ry="18" /><ellipse cx="-26" cy="-8" rx="28" ry="13" />
    </g>
  </g>
);

const FLOWERS = [[60, 880, '#ff6b8b', 1.1], [120, 862, '#ffd54a', 0.9], [330, 880, '#b388ff', 1], [470, 868, '#ff9f5a', 0.9], [770, 874, '#ff6b8b', 1.1], [900, 884, '#ffd54a', 1],
  [1000, 866, '#7cc5ff', 0.9], [1190, 880, '#ff6b8b', 1.1], [1300, 864, '#b388ff', 1], [1390, 882, '#ffd54a', 1]];

/** Full-screen countryside background for the sign-in and register pages (wide). */
export function FarmBackdrop({ className = '' }) {
  return (
    <svg className={`farm-backdrop ${className}`} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <SkyAndLights w={1440} h={900} sunX={700} sunY={190} sunR={66} id="W" />
      <Cloud x={520} y={78} s={1.15} cls="cloud-a" /><Cloud x={1010} y={120} s={1.5} cls="cloud-b" /><Cloud x={1230} y={250} s={1} cls="cloud-a" />
      <path className="hill-far" d="M0 620C200 570 420 600 640 622C860 645 1100 590 1440 610V900H0z" fill="#7fcf8f" />
      <Barn x={640} y={642} s={1.3} />
      <Tree x={500} y={668} s={1.1} tone={2} /><Tree x={905} y={662} s={1.25} tone={1} /><Tree x={1010} y={672} s={0.9} tone={3} />
      <path className="hill-mid" d="M0 700C240 650 480 690 720 705C960 720 1180 670 1440 690V900H0z" fill="#4fb870" />
      <Fence x={40} y={706} n={10} />
      <path className="hill-near" d="M0 790C260 750 520 780 780 795C1040 810 1240 770 1440 785V900H0z" fill="#2f9e5b" />
      <Hen x={250} y={808} s={1.75} />
      <Hen x={610} y={858} s={0.95} flip />
      <Chick x={706} y={852} s={1.3} />
      <Nest x={1120} y={842} s={1.15} />
      {FLOWERS.map(([fx, fy, c, fs]) => <Flower key={`${fx}-${fy}`} x={fx} y={fy} c={c} s={fs} />)}
    </svg>
  );
}

/** Compact scene used as the header banner on phones. */
export function FarmScene({ className = '' }) {
  return (
    <svg className={`farm-scene ${className}`} viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <SkyAndLights w={600} h={520} sunX={440} sunY={132} sunR={56} id="C" />
      <Cloud x={120} y={110} s={0.9} cls="cloud-a" /><Cloud x={330} y={215} s={0.7} cls="cloud-b" />
      <path className="hill-far" d="M0 330C100 286 210 304 320 322C430 340 520 298 600 308V520H0z" fill="#7fcf8f" />
      <Barn x={388} y={326} />
      <Tree x={300} y={332} s={0.7} tone={2} /><Tree x={560} y={316} s={0.8} tone={1} />
      <path className="hill-mid" d="M0 384C100 346 210 364 310 376C410 388 500 352 600 364V520H0z" fill="#4fb870" />
      <Fence x={36} y={378} n={7} />
      <path className="hill-near" d="M0 446C120 414 260 434 360 450C460 466 540 434 600 440V520H0z" fill="#2f9e5b" />
      <Hen x={150} y={452} s={1.18} />
      <Hen x={338} y={488} s={0.62} flip />
      <Chick x={404} y={484} s={0.9} />
      <Nest x={508} y={482} />
      <Flower x={30} y={510} c="#ff6b8b" /><Flower x={252} y={506} c="#ffd54a" s={0.9} /><Flower x={580} y={510} c="#b388ff" />
    </svg>
  );
}

/** Small hen and eggs, used in the dashboard welcome banner. */
export function Mascot({ size = 150 }) {
  return (
    <svg width={size} height={size * 0.78} viewBox="0 0 250 195" role="img" aria-label="Hen with eggs">
      <ellipse cx="128" cy="170" rx="112" ry="10" fill="#0f3d2e" opacity=".12" />
      <Hen x={112} y={150} s={1.1} />
      <Egg x={196} y={158} s={0.95} />
      <Egg x={226} y={165} s={0.8} fill="#f0d4ab" shade="#d9b585" />
    </svg>
  );
}

/** Friendly illustration for empty lists. */
export function EmptyArt({ size = 96 }) {
  return (
    <svg width={size} height={size * 0.82} viewBox="0 0 120 98" aria-hidden="true">
      <ellipse cx="60" cy="86" rx="46" ry="7" fill="#1f9d55" opacity=".12" />
      <path d="M22 62C24 80 42 88 60 88S96 80 98 62C84 70 36 70 22 62z" fill="#d59a52" />
      <path d="M22 62C36 56 48 62 60 60S84 56 98 62c-14 8-62 8-76 0z" fill="#e6b574" />
      <Egg x={60} y={44} s={1.5} />
      <path d="M92 20l2.4 5.6L100 28l-5.6 2.4L92 36l-2.4-5.6L84 28l5.6-2.4z" fill={YOLK} />
      <path d="M26 30l1.6 3.6L31 35l-3.4 1.4L26 40l-1.6-3.6L21 35l3.4-1.4z" fill="#8ee0a8" />
    </svg>
  );
}
