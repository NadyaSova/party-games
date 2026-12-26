import type { ComponentChildren } from 'preact';

// Игрушка рисуется в поле 76×88: петелька вверху, центр около (0, 45).
const TOY_BOX = '-38 2 76 88';
const GOLD = '#f4b942';
const RED = '#d3245a';
const NIGHT = '#101c2b';
const MASK = 'M-27 -9h54c1 10-6 16-14 16-7 0-10-5-13-5s-6 5-13 5c-8 0-15-6-14-16z';

function star(cy: number, outer: number, inner: number, rays: number): string {
  return Array.from({ length: rays * 2 }, (_, i) => {
    const angle = ((i * 180) / rays - 90) * (Math.PI / 180);
    const r = i % 2 ? inner : outer;
    return `${(r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
}

const Cap = () => (
  <>
    <path d="M-4 9a4 4 0 0 1 8 0" fill="none" stroke={GOLD} stroke-width="2" />
    <rect x="-7" y="9" width="14" height="9" rx="2" fill={GOLD} />
  </>
);

const Shine = () => (
  <path
    d="M-19 38a20 20 0 0 1 10-13"
    fill="none"
    stroke="#fff"
    stroke-opacity=".75"
    stroke-width="4"
    stroke-linecap="round"
  />
);

const Icicle = ({ body, stripe }: { body: string; stripe: string }) => (
  <>
    <path d="M-13 18h26L4 82q-4 6-8 0z" fill={body} />
    <path d="M-13 22L12 32M-11 36L10 45M-9 50L8 58M-7 63L6 70" stroke={stripe} stroke-width="5" />
  </>
);

const Ball = ({ body, band }: { body: string; band: string }) => (
  <>
    <circle cy="45" r="28" fill={body} />
    <path d="M-28 45q14-9 28 0t28 0v8q-14 9-28 0t-28 0z" fill={band} />
    <Shine />
  </>
);

const Mirror = ({ body, inside, rays }: { body: string; inside: string; rays: string }) => (
  <>
    <circle cy="45" r="28" fill={body} />
    <circle cy="47" r="18" fill={inside} />
    <polygon points={star(47, 16, 6, 8)} fill={rays} />
    <Shine />
  </>
);

const Cone = ({ body, scales }: { body: string; scales: string }) => (
  <>
    <ellipse cy="48" rx="22" ry="31" fill={body} />
    <path
      d="M-19 28q9.5 11 19 0t19 0M-19 40q9.5 11 19 0t19 0M-19 52q9.5 11 19 0t19 0M-15 64q7.5 11 15 0t15 0"
      fill="none"
      stroke={scales}
      stroke-width="3.5"
      stroke-linecap="round"
    />
  </>
);

const Lantern = ({ body, base, light }: { body: string; base: string; light: string }) => (
  <>
    <path d="M-17 28L-9 18H9L17 28z" fill={body} />
    <rect x="-21" y="28" width="42" height="40" rx="4" fill={body} />
    <rect x="-14" y="34" width="12" height="27" rx="6" fill={light} />
    <rect x="2" y="34" width="12" height="27" rx="6" fill={light} />
    <path d="M-13 68h26l-5 9h-16z" fill={base} />
  </>
);

const Star = ({ body, middle }: { body: string; middle: string }) => (
  <>
    <polygon points={star(47, 34, 16, 5)} fill={body} stroke={body} stroke-width="4" stroke-linejoin="round" />
    <polygon points={star(47, 18, 8, 5)} fill={middle} />
  </>
);

const Mandarin = () => (
  <>
    <ellipse cy="48" rx="31" ry="27" fill="#ff9420" />
    <path d="M29 38a31 27 0 0 1-56 21q36 14 56-21z" fill="#e8730c" />
    <path
      d="M-15 63h.01M-4 67h.01M8 64h.01M-21 53h.01M19 57h.01M21 45h.01M13 35h.01M-9 57h.01M4 55h.01"
      stroke="#c95a06"
      stroke-width="2.6"
      stroke-linecap="round"
    />
    <path d="M0 21Q9 9 29 15 22 31 0 21z" fill="#7fce6b" />
    <path d="M0 21Q-8 13-22 18-15 29 0 21z" fill="#58b05a" />
    <path d="M2 21Q13 20 23 17" fill="none" stroke="#3c8a45" stroke-width="1.8" stroke-linecap="round" />
    <path d="M-23 45a22 20 0 0 1 9-13" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round" />
  </>
);

// Порядок такой же, как у названий в src/logic/toys.ts: номер хранит база.
const TOYS: (() => ComponentChildren)[] = [
  () => <Icicle body="#cfeaf5" stripe="#4d9fc9" />,
  () => <Star body="#f7d774" middle={RED} />,
  () => <Mirror body="#8fc7e8" inside="#1f5f8f" rays="#fff3cf" />,
  () => <Ball body={RED} band="#ffd9e2" />,
  () => <Lantern body="#f08a3c" base="#c9602a" light="#fff0b8" />,
  () => <Cone body="#c9793a" scales="#fbe6cf" />,
  () => <Icicle body="#ffe3ea" stripe={RED} />,
  () => <Star body="#e8f3f7" middle="#4d9fc9" />,
  () => <Mirror body="#f0b43c" inside="#8a2346" rays="#ffe9b0" />,
  () => <Ball body="#3f8fc4" band="#e3f2fa" />,
  () => <Lantern body="#b79be0" base="#8b6cbd" light="#fff0b8" />,
  () => <Cone body="#e58aa5" scales="#fff" />,
  () => <Mandarin />,
];
const RED_BALL = 3;
const shape = (toy: number) => TOYS[toy % TOYS.length]?.();

const Mask = () => (
  <g transform="translate(0 46) scale(1.15)">
    <path d={MASK} fill={NIGHT} />
    <circle cx="-11" cy="-2" r="3.6" fill="#fff" />
    <circle cx="11" cy="-2" r="3.6" fill="#fff" />
  </g>
);

/** Маска без игрушки: на карточке самозванца. */
export const MaskSign = () => (
  <svg class="mask" viewBox="-32 33 64 21" aria-hidden="true">
    <Mask />
  </svg>
);

/** Маска сдвинута на лоб: ведущего узнали. */
const MaskUp = () => (
  <>
    <g transform="translate(0 25) rotate(-7) scale(1.02)">
      <path d={MASK} fill={NIGHT} />
      <circle cx="-11" cy="-2" r="3.6" fill={RED} />
      <circle cx="11" cy="-2" r="3.6" fill={RED} />
    </g>
    <circle cx="-10" cy="41" r="3.4" fill={NIGHT} />
    <circle cx="10" cy="41" r="3.4" fill={NIGHT} />
    <path d="M-9 60q9 7 18 0" fill="none" stroke={NIGHT} stroke-width="3" stroke-linecap="round" />
  </>
);

interface ToyProps {
  toy: number;
  masked?: boolean;
  /** Занята: только тёмный силуэт. */
  gone?: boolean;
}

/** Игрушка игрока. Размер задаёт CSS. */
export function Toy({ toy, masked = false, gone = false }: ToyProps) {
  return (
    <svg class={gone ? 'toy gone' : 'toy'} viewBox={TOY_BOX} aria-hidden="true">
      <Cap />
      {shape(toy)}
      {masked && <Mask />}
    </svg>
  );
}

/** Место для игрушки, пока она не выбрана. */
export const NoToy = () => <Toy toy={RED_BALL} gone />;

interface Needles {
  dark: string;
  light: string;
  stem: string;
}

/** Еловая ветка: иголки парами вдоль дуги, к концу короче. */
function branch(x0: number, y0: number, x1: number, y1: number, sag: number, length: number): Needles {
  let dark = '';
  let light = '';
  const steps = Math.round(Math.hypot(x1 - x0, y1 - y0) / 6);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t);
    const along = Math.atan2(y1 - y0 + sag * 4 * (1 - 2 * t), x1 - x0);
    const size = length * (1 - t * 0.55) * (0.88 + 0.12 * Math.sin(i * 2.4));
    for (const side of [-1, 1]) {
      const angle = along + side * (0.75 + 0.1 * Math.sin(i * 1.7));
      const needle = `M${x.toFixed(1)} ${y.toFixed(1)}l${(size * Math.cos(angle)).toFixed(1)} ${(size * Math.sin(angle)).toFixed(1)}`;
      if ((i + (side > 0 ? 1 : 0)) % 2) dark += needle;
      else light += needle;
    }
  }
  const stem = `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`;
  return { dark, light, stem };
}

const Branch = ({ needles }: { needles: Needles }) => (
  <g fill="none" stroke-linecap="round">
    <path d={needles.dark} stroke="#1f7059" stroke-width="4" />
    <path d={needles.light} stroke="#35977a" stroke-width="3.5" />
    <path d={needles.stem} stroke="#7a5236" stroke-width="5" />
  </g>
);

// Ветки длиннее рисунка: на широком или низком экране они доходят до краёв.
const TREE = [branch(520, -40, 120, 62, 14, 52), branch(-130, -34, 250, 58, 20, 56)];
const TWIG = [branch(470, -26, 150, 16, 10, 34), branch(-80, -20, 240, 14, 12, 36)];

export function Pencil() {
  return (
    <svg class="pencil" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4" />
    </svg>
  );
}

/** Ветка вверху экранов раунда. */
export function Twig() {
  return (
    <svg class="twig" viewBox="0 0 390 84" aria-hidden="true">
      {TWIG.map((needles, i) => (
        <Branch key={i} needles={needles} />
      ))}
    </svg>
  );
}

function Hanging({ x, from, y, scale, children }: { x: number; from: number; y: number; scale: number; children: ComponentChildren }) {
  return (
    <>
      <path d={`M${x} ${from}V${y + 7 * scale}`} stroke="#d9e9e2" stroke-width="1.5" />
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <Cap />
        {children}
      </g>
    </>
  );
}

interface TreeProps {
  /** Есть только на стартовом экране: шар в маске — вход для ведущего. */
  onBall?: () => void;
  /** Маска сдвинута на лоб. */
  unmasked?: boolean;
}

/** Ветка с игрушками на экранах входа. */
export function Tree({ onBall, unmasked = false }: TreeProps) {
  const ball = (
    <svg class="ball-art" viewBox="110 76 170 309" aria-hidden="true">
      <Hanging x={195} from={70} y={182} scale={2.25}>
        {shape(RED_BALL)}
        {unmasked ? <MaskUp /> : <Mask />}
      </Hanging>
    </svg>
  );
  return (
    <div class="tree">
      <svg class="tree-art" viewBox="0 0 390 410" aria-hidden="true">
        {TREE.map((needles, i) => (
          <Branch key={i} needles={needles} />
        ))}
        <Hanging x={34} from={40} y={92} scale={1.1}>{shape(0)}</Hanging>
        <Hanging x={92} from={62} y={164} scale={1.1}>{shape(2)}</Hanging>
        <Hanging x={298} from={50} y={164} scale={1.1}>{shape(1)}</Hanging>
        <Hanging x={356} from={30} y={92} scale={1.1}>{shape(4)}</Hanging>
      </svg>
      {onBall ? (
        <button type="button" class="ball" aria-label="Войти как ведущий" onClick={onBall}>
          {ball}
        </button>
      ) : (
        <div class="ball">{ball}</div>
      )}
    </div>
  );
}
