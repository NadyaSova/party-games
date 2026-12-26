import type { Player } from './room';

/** Завершить игру можно, когда есть кого объявить победителем. */
export function canFinish(players: Player[]): boolean {
  return players.some(({ score }) => score > 0);
}

/** Лучшие сверху. При равном счёте порядок прежний. */
export function byScore<T extends { score: number }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => b.score - a.score);
}

/** Все, у кого больше всего очков. */
export function winners(players: Player[]): Player[] {
  const top = Math.max(...players.map(({ score }) => score));
  return players.filter(({ score }) => score === top);
}

/** «Победитель: Аня», «Победители: Аня и Боря», «Победители: Аня, Боря и Вера». */
export function victoryTitle(names: string[]): string {
  if (names.length === 1) return `Победитель: ${names[0]}`;
  return `Победители: ${names.slice(0, -1).join(', ')} и ${names.at(-1)}`;
}
