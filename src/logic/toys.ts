/**
 * Названия игрушек для чтения с экрана. Номер игрушки хранит база (impostor_players.toy),
 * порядок такой же, как у рисунков в src/art.tsx. На 12 игроков хватает.
 */
export const TOY_NAMES = [
  'Голубая сосулька',
  'Золотая звезда',
  'Голубой шар с огоньком',
  'Красный шар',
  'Оранжевый фонарик',
  'Коричневая шишка',
  'Розовая сосулька',
  'Белая звезда',
  'Золотой шар с огоньком',
  'Синий шар',
  'Сиреневый фонарик',
  'Розовая шишка',
  'Мандаринка',
];

/** Сколько игрушек на каждой леске. */
const LINES = [4, 5, 4];
/** Расстояние между игрушками в долях ширины экрана. */
const STEP = 0.185;

export interface Spot {
  toy: number;
  /** Место по ширине: 0 — левый край, 1 — правый. */
  x: number;
  /** Насколько здесь провисла леска: 0 у краёв, 1 посередине. */
  sag: number;
}

/** Где висит каждая игрушка: по лескам сверху вниз. */
export function garlands(): Spot[][] {
  let toy = 0;
  return LINES.map((count) =>
    Array.from({ length: count }, (_, i) => {
      const x = 0.5 + (i - (count - 1) / 2) * STEP;
      return { toy: toy++, x, sag: 4 * x * (1 - x) };
    }),
  );
}

/** Номер игрушки по id игрока. Кого уже нет в комнате, тоже получает игрушку. */
export function toyFinder(players: { id: number; toy: number }[]): (id: number) => number {
  const toys = new Map(players.map(({ id, toy }) => [id, toy]));
  return (id) => toys.get(id) ?? id % TOY_NAMES.length;
}
